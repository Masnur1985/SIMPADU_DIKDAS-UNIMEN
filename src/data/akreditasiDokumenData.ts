import {
  DokumenAkreditasiItem,
  RubrikPenilaianItem,
  KomponenRubrikDokumen,
  PenilaianReviewerDokumen,
  JenisDokumenAkreditasi
} from '../types/akreditasi';
import { ELEMEN_BUKU4_DATA } from './akreditasiBuku4Data';

/**
 * Mesin Pemetaan Otomatis Rubrik Penilaian untuk Dokumen Akreditasi
 * Menghasilkan komponen rubrik dan deskriptor penilaian harkat (Skor 4, 3, 2, 1)
 * berdasarkan elemen matriks Buku 4 LAMDIK, jenis dokumen, dan substansi bukti fisik.
 */
export function generatePemetaanRubrikDokumen(
  elemenNomor: number,
  jenisDokumen: JenisDokumenAkreditasi,
  namaDokumen: string
): KomponenRubrikDokumen[] {
  const el = ELEMEN_BUKU4_DATA.find((item) => item.nomor === elemenNomor);
  const namaElemen = el?.namaElemen || `Elemen #${elemenNomor}`;
  const deskripsiSkor4 = el?.harkat.skor4 || 'Melampaui standar mutu SN-Dikti dan kriteria Buku 4 LAMDIK.';
  const deskripsiSkor3 = el?.harkat.skor3 || 'Memenuhi standar mutu SN-Dikti secara konsisten.';
  const isSPU = el?.isSyaratUnggul;

  return [
    {
      id: `komp-${elemenNomor}-1`,
      namaKomponen: 'Legalitas Formal & Otoritas SK/Dokumen',
      deskripsi: `Keabsahan dokumen ${jenisDokumen}, ketetapan tanda tangan basah/elektronik, stempel, nomor arsip resmi, dan masa berlaku dokumen.`,
      bobotKomponen: 20,
      skor: 4,
      rubrikPanduan: {
        skor4: 'Dokumen disahkan oleh pejabat tertinggi (Rektor/Direktur PPs), memuat nomor surat/SK resmi, bertanggal mutakhir dalam rentang evaluasi TS, dan memiliki nomor arsip sah.',
        skor3: 'Dokumen legal bertandatangan pimpinan unit, memiliki nomor surat namun beberapa lampiran administratif bersifat internal program studi.',
        skor2: 'Dokumen berupa draf final atau surat pengantar tanpa lampiran pengesahan pimpinan universitas/fakultas.',
        skor1: 'Dokumen tidak memiliki nomor surat, tanggal pengesahan, atau tanda tangan pejabat berwenang.'
      },
      statusKesesuaian: 'Sangat Memenuhi',
      catatanReviewer: 'Nomor SK/surat dan legalitas pejabat berwenang terverifikasi sahih.'
    },
    {
      id: `komp-${elemenNomor}-2`,
      namaKomponen: isSPU
        ? `Kesesuaian Substansi dengan Syarat Perlu Unggul (${namaElemen})`
        : `Kesesuaian Substansi dengan Standar Harkat 4 (${namaElemen})`,
      deskripsi: `Kesesuaian isi berkas ${namaDokumen} terhadap indikator pencapaian harkat 4 Buku 4 LAMDIK: "${deskripsiSkor4.slice(0, 100)}..."`,
      bobotKomponen: 35,
      skor: 4,
      rubrikPanduan: {
        skor4: `Substansi bukti fisik secara sempurna membuktikan: ${deskripsiSkor4}`,
        skor3: `Substansi bukti fisik memenuhi standar dasar: ${deskripsiSkor3}`,
        skor2: 'Substansi bukti fisik hanya memenuhi sebagian indikator penilaian, belum sepenuhnya melampaui SN-Dikti.',
        skor1: 'Substansi dokumen tidak relevan dengan indikator penilaian elemen Buku 4 LAMDIK.'
      },
      statusKesesuaian: 'Sangat Memenuhi',
      catatanReviewer: 'Substansi dokumen sangat relevan dan membuktikan pencapaian Skor 4.0 tanpa sanggahan.'
    },
    {
      id: `komp-${elemenNomor}-3`,
      namaKomponen: 'Keterverifikasian Data & Kelengkapan Bukti Riil',
      deskripsi: 'Ketersediaan data mentah pendukung (raw data), rekapitulasi, tautan sistem informasi, dan bukti fisik lampiran yang dapat diuji silang (cross-check).',
      bobotKomponen: 25,
      skor: 4,
      rubrikPanduan: {
        skor4: 'Data dukung lengkap, menyertakan bukti fisik riil (portofolio karya, transkrip, daftar hadir, tautan repositori/pangkalan data), tanpa celah data.',
        skor3: 'Data dukung memadai untuk mayoritas indikator, namun ada sebagian kecil lampiran yang berupa data agregat.',
        skor2: 'Bukti hanya berupa narasi laporan tanpa lampiran data dukung fisik yang dapat diverifikasi silang.',
        skor1: 'Tidak ada data pendukung atau lampiran pembuktian riil sama sekali.'
      },
      statusKesesuaian: 'Sangat Memenuhi',
      catatanReviewer: 'Data dukung lengkap dan terintegrasi dengan basis data SIMPRODI.'
    },
    {
      id: `komp-${elemenNomor}-4`,
      namaKomponen: 'Keterukuran Dampak & Peningkatan Mutu Berkelanjutan (CQI)',
      deskripsi: 'Analisis evaluasi diri, keterukuran dampak terhadap lulusan/sivitas, serta rencana tindak lanjut perbaikan terstruktur (siklus PPEPP/CQI).',
      bobotKomponen: 20,
      skor: 4,
      rubrikPanduan: {
        skor4: 'Dokumen memuat evaluasi dampak terukur, analisis tren kinerja multi-tahun, serta bukti tindak lanjut peningkatan mutu (P4 PPEPP).',
        skor3: 'Terdapat analisis ketercapaian kinerja namun rencana peningkatan mutu masih bersifat umum.',
        skor2: 'Hanya memuat pelaporan kegiatan tanpa evaluasi reflektif dan tanpa rencana tindak lanjut.',
        skor1: 'Dokumen bersifat formalitas rutin tanpa analisis dampak atau tindak lanjut.'
      },
      statusKesesuaian: 'Sangat Memenuhi',
      catatanReviewer: 'Terdapat rekaman tindak lanjut perbaikan mutu berbasis siklus PPEPP.'
    }
  ];
}

/**
 * Menghitung skor akhir terbobot dan predikat kelayakan dokumen dari reviewer
 */
export function hitungSkorReviewer(komponen: KomponenRubrikDokumen[]): {
  skorAkhir: number;
  predikat: 'Unggul (Skor 4)' | 'Baik Sekali (Skor 3)' | 'Baik (Skor 2)' | 'Perlu Perbaikan (Skor 1)';
} {
  const totalTerbobot = komponen.reduce((acc, k) => acc + k.skor * (k.bobotKomponen / 100), 0);
  const skorAkhir = Math.round(totalTerbobot * 100) / 100;
  let predikat: 'Unggul (Skor 4)' | 'Baik Sekali (Skor 3)' | 'Baik (Skor 2)' | 'Perlu Perbaikan (Skor 1)' = 'Unggul (Skor 4)';
  if (skorAkhir >= 3.5) {
    predikat = 'Unggul (Skor 4)';
  } else if (skorAkhir >= 2.8) {
    predikat = 'Baik Sekali (Skor 3)';
  } else if (skorAkhir >= 2.0) {
    predikat = 'Baik (Skor 2)';
  } else {
    predikat = 'Perlu Perbaikan (Skor 1)';
  }
  return { skorAkhir, predikat };
}

export const INITIAL_DOKUMEN_AKREDITASI: DokumenAkreditasiItem[] = [
  // --- Kriteria 1: Visi Keilmuan ---
  {
    id: 'dok-k1-01',
    elemenNomor: 1,
    kriteriaId: 1,
    kriteriaKode: 'K1',
    namaDokumen: 'SK Rektor Penetapan Visi Keilmuan & Rencana Strategis S2 Dikdas',
    namaFile: 'SK_Rektor_No_104_2024_VMTS_S2_Pendidikan_Dasar.pdf',
    ukuranFile: '2.4 MB',
    tanggalUnggah: '2026-01-15',
    jenisDokumen: 'SK & Kebijakan Resmi',
    nomorSurat: '104/KEP/II.3.AU/F/2024',
    tautanDokumen: '#',
    pengunggahNama: 'Dr. Masnur, S.Pd., M.Pd.',
    pengunggahRole: 'Ketua Tim Taskforce Akreditasi',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Dr. Drs. Yunus Busa, M.Si. (Direktur PPs)',
    tanggalVerifikasi: '2026-01-18',
    catatanVerifikasi: 'Dokumen lengkap, bertandatangan basah & cap digital, memuat keunikan pendidikan holistik pedesaan berkeadaban.',
    kontribusiSkor: 'Mendukung Skor 4 (Unggul)',
    sha256Hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    nomorRegistrasiArsip: 'REG-MUTU-2026-001',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(1, 'SK & Kebijakan Resmi', 'SK Rektor Penetapan Visi Keilmuan & Rencana Strategis S2 Dikdas'),
    penilaianReviewer: {
      reviewerNama: 'Dr. Masnur, S.Pd., M.Pd.',
      reviewerRole: 'Asesor Internal LAMDIK Pascasarjana',
      tanggalPenilaian: '2026-01-20',
      komponenPenilaian: generatePemetaanRubrikDokumen(1, 'SK & Kebijakan Resmi', 'SK Rektor Penetapan Visi Keilmuan & Rencana Strategis S2 Dikdas'),
      skorAkhirDokumen: 4.0,
      predikatDokumen: 'Unggul (Skor 4)',
      catatanKeseluruhan: 'SK Rektor memiliki kekuatan hukum definitif dan memayungi seluruh keunikan kurikulum dan arah riset S2 Dikdas UNIMEN.',
      sudahDinilai: true
    }
  },
  {
    id: 'dok-k1-02',
    elemenNomor: 2,
    kriteriaId: 1,
    kriteriaKode: 'K1',
    namaDokumen: 'Laporan Sosialisasi, Pemahaman, dan Umpan Balik VMTS Pemangku Kepentingan',
    namaFile: 'Laporan_Evaluasi_Pemahaman_VMTS_Stakeholders_2025_2026.pdf',
    ukuranFile: '4.1 MB',
    tanggalUnggah: '2026-02-02',
    jenisDokumen: 'Hasil Asesmen, Evaluasi & Audit',
    nomorSurat: '018/L-MUTU/UNIMEN/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Gugus Kendali Mutu S2 Dikdas',
    pengunggahRole: 'Auditor Internal',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Ketua LPM UNIMEN',
    tanggalVerifikasi: '2026-02-05',
    catatanVerifikasi: 'Tingkat pemahaman sivitas akademika dan mitra sekolah dasar mencapai 94.6% (Sangat Baik).',
    kontribusiSkor: 'Mendukung Skor 4 (Unggul)',
    sha256Hash: 'a7c92b451234ef567890abcdef1234567890abcdef1234567890abcdef123456',
    nomorRegistrasiArsip: 'REG-MUTU-2026-002',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(2, 'Hasil Asesmen, Evaluasi & Audit', 'Laporan Sosialisasi, Pemahaman, dan Umpan Balik VMTS'),
    penilaianReviewer: {
      reviewerNama: 'Dr. Masnur, S.Pd., M.Pd.',
      reviewerRole: 'Asesor Internal LAMDIK Pascasarjana',
      tanggalPenilaian: '2026-02-06',
      komponenPenilaian: generatePemetaanRubrikDokumen(2, 'Hasil Asesmen, Evaluasi & Audit', 'Laporan Sosialisasi, Pemahaman, dan Umpan Balik VMTS'),
      skorAkhirDokumen: 3.9,
      predikatDokumen: 'Unggul (Skor 4)',
      catatanKeseluruhan: 'Instrumen survei validitas tinggi dan melibatkan 120 responden dari dosen, guru pamong, dan kepala sekolah mitra.',
      sudahDinilai: true
    }
  },

  // --- Kriteria 2: Tata Pamong & Tata Kelola ---
  {
    id: 'dok-k2-01',
    elemenNomor: 5,
    kriteriaId: 2,
    kriteriaKode: 'K2',
    namaDokumen: 'Buku Manual Sistem Tata Pamong & Pedoman Good Governance UPPS Pascasarjana',
    namaFile: 'Manual_Tata_Pamong_OTK_Pascasarjana_UNIMEN_2025.pdf',
    ukuranFile: '3.8 MB',
    tanggalUnggah: '2026-01-20',
    jenisDokumen: 'Pedoman & Standar Mutu',
    nomorSurat: '088/PED-PPs/UNIMEN/2025',
    tautanDokumen: '#',
    pengunggahNama: 'Sekretaris Taskforce',
    pengunggahRole: 'Staf Mutu PPs',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Dr. Drs. Yunus Busa, M.Si.',
    tanggalVerifikasi: '2026-01-24',
    catatanVerifikasi: 'Struktur kepemimpinan kredibel, transparan, akuntabel, bertanggung jawab, dan adil.',
    kontribusiSkor: 'Mendukung Skor 4 (Unggul)',
    sha256Hash: 'b5e1a389f412c9876543210fedcba9876543210fedcba9876543210fedcba987',
    nomorRegistrasiArsip: 'REG-MUTU-2026-005',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(5, 'Pedoman & Standar Mutu', 'Buku Manual Sistem Tata Pamong'),
    penilaianReviewer: {
      reviewerNama: 'Dr. Drs. Yunus Busa, M.Si.',
      reviewerRole: 'Auditor Mutu Pascasarjana',
      tanggalPenilaian: '2026-01-25',
      komponenPenilaian: generatePemetaanRubrikDokumen(5, 'Pedoman & Standar Mutu', 'Buku Manual Sistem Tata Pamong'),
      skorAkhirDokumen: 3.85,
      predikatDokumen: 'Unggul (Skor 4)',
      catatanKeseluruhan: 'Struktur organisasi dan tata kerja (OTK) menjamin kepemimpinan fungsional dan operasional yang efektif.',
      sudahDinilai: true
    }
  },

  // --- Kriteria 3: Mahasiswa (Termasuk SPU-4) ---
  {
    id: 'dok-k3-01',
    elemenNomor: 14,
    kriteriaId: 3,
    kriteriaKode: 'K3',
    namaDokumen: 'Portofolio Publikasi Mahasiswa S2 pada Jurnal Sinta 2, Sinta 3 & Paten HKI (SPU-4)',
    namaFile: 'Bukti_Publikasi_Karya_Inovatif_Mahasiswa_S2_Dikdas_SPU4.pdf',
    ukuranFile: '8.6 MB',
    tanggalUnggah: '2026-02-10',
    jenisDokumen: 'Bukti Implementasi & Laporan Kinerja',
    nomorSurat: '042/PUB-MHS/PPs/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Pengelola Jurnal & Repository PPs',
    pengunggahRole: 'Tim Publikasi Ilmiah',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Dr. Masnur, S.Pd., M.Pd.',
    tanggalVerifikasi: '2026-02-12',
    catatanVerifikasi: 'Persentase publikasi mahasiswa mencapai 37.5% (15/40 mahasiswa aktif), melampaui syarat unggul 25%.',
    kontribusiSkor: 'Syarat Perlu Unggul',
    sha256Hash: 'f4e2d1c0b9a876543210fedcba0987654321fedcba9876543210abcdef012345',
    nomorRegistrasiArsip: 'REG-SPU-2026-014',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(14, 'Bukti Implementasi & Laporan Kinerja', 'Portofolio Publikasi Mahasiswa S2 pada Jurnal Sinta 2/3 & Paten HKI'),
    penilaianReviewer: {
      reviewerNama: 'Dr. Masnur, S.Pd., M.Pd.',
      reviewerRole: 'Asesor Internal LAMDIK Pascasarjana',
      tanggalPenilaian: '2026-02-13',
      komponenPenilaian: generatePemetaanRubrikDokumen(14, 'Bukti Implementasi & Laporan Kinerja', 'Portofolio Publikasi Mahasiswa S2 pada Jurnal Sinta 2/3 & Paten HKI'),
      skorAkhirDokumen: 4.0,
      predikatDokumen: 'Unggul (Skor 4)',
      catatanKeseluruhan: 'Capaian 37.5% mahasiswa sebagai penulis pertama di jurnal Sinta 2/3 dan HKI melampaui target syarat unggul (25%). Semua tautan artikel aktif.',
      sudahDinilai: true
    }
  },
  {
    id: 'dok-k3-02',
    elemenNomor: 12,
    kriteriaId: 3,
    kriteriaKode: 'K3',
    namaDokumen: 'Laporan Pelacakan Minat Calon Mahasiswa Baru & Rasio Keketatan Seleksi PMB S2',
    namaFile: 'Laporan_Seleksi_PMB_dan_Keketatan_S2_Dikdas_2023_2025.pdf',
    ukuranFile: '2.1 MB',
    tanggalUnggah: '2026-01-28',
    jenisDokumen: 'Bukti Implementasi & Laporan Kinerja',
    nomorSurat: '012/PMB-PPs/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Panitia PMB Pascasarjana',
    pengunggahRole: 'Staf Akademik',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Dr. Masnur, S.Pd., M.Pd.',
    tanggalVerifikasi: '2026-02-01',
    catatanVerifikasi: 'Rasio pendaftar terhadap yang diterima 1 : 2.4, tren pendaftar naik 28% per tahun.',
    kontribusiSkor: 'Mendukung Skor 4 (Unggul)',
    sha256Hash: '9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b',
    nomorRegistrasiArsip: 'REG-MUTU-2026-012',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(12, 'Bukti Implementasi & Laporan Kinerja', 'Laporan Seleksi PMB dan Keketatan S2 Dikdas')
  },

  // --- Kriteria 4: Dosen & Tenaga Kependidikan (Termasuk SPU-1) ---
  {
    id: 'dok-k4-01',
    elemenNomor: 18,
    kriteriaId: 4,
    kriteriaKode: 'K4',
    namaDokumen: 'Berkas Portofolio Ijazah Doktor S3 & SK Jabatan Fungsional DTPS S2 Dikdas (SPU-1)',
    namaFile: 'Portofolio_Kualifikasi_Doktor_dan_Jabatan_Lektor_Kepala_DTPS_SPU1.pdf',
    ukuranFile: '12.4 MB',
    tanggalUnggah: '2026-01-10',
    jenisDokumen: 'SK & Kebijakan Resmi',
    nomorSurat: '007/SDM-PPs/UNIMEN/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Biro Kepegawaian & SDM UNIMEN',
    pengunggahRole: 'Admin SDM Universitas',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Dr. Drs. Yunus Busa, M.Si.',
    tanggalVerifikasi: '2026-01-12',
    catatanVerifikasi: '100% DTPS berkualifikasi Doktor (S3), 4 DTPS memiliki jabatan Lektor Kepala. Syarat Perlu Unggul 100% Valid.',
    kontribusiSkor: 'Syarat Perlu Unggul',
    sha256Hash: '1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    nomorRegistrasiArsip: 'REG-SPU-2026-018',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(18, 'SK & Kebijakan Resmi', 'Berkas Portofolio Ijazah Doktor S3 & SK Jabatan Fungsional DTPS (SPU-1)'),
    penilaianReviewer: {
      reviewerNama: 'Dr. Drs. Yunus Busa, M.Si.',
      reviewerRole: 'Auditor Mutu Pascasarjana',
      tanggalPenilaian: '2026-01-14',
      komponenPenilaian: generatePemetaanRubrikDokumen(18, 'SK & Kebijakan Resmi', 'Berkas Portofolio Ijazah Doktor S3 & SK Jabatan Fungsional DTPS (SPU-1)'),
      skorAkhirDokumen: 4.0,
      predikatDokumen: 'Unggul (Skor 4)',
      catatanKeseluruhan: '13 dosen tetap seluruhnya bergelar Doktor S3. Empat dosen telah berjabatan Lektor Kepala dengan NIDN dan SISTER aktif.',
      sudahDinilai: true
    }
  },
  {
    id: 'dok-k4-02',
    elemenNomor: 21,
    kriteriaId: 4,
    kriteriaKode: 'K4',
    namaDokumen: 'Rekapitulasi Kinerja Beban Kerja Dosen (BKD) & Sertifikasi Pendidik DTPS',
    namaFile: 'Laporan_Audit_BKD_SISTER_dan_Serdos_DTPS_2024_2025.pdf',
    ukuranFile: '5.2 MB',
    tanggalUnggah: '2026-02-14',
    jenisDokumen: 'Hasil Asesmen, Evaluasi & Audit',
    nomorSurat: '065/BKD-LPM/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Gugus Kendali Mutu S2 Dikdas',
    pengunggahRole: 'Auditor Internal',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Ketua LPM UNIMEN',
    tanggalVerifikasi: '2026-02-16',
    catatanVerifikasi: 'Rata-rata ekuivalensi waktu mengajar 14.2 SKS/semester, 100% DTPS lulus sertifikasi pendidik.',
    kontribusiSkor: 'Mendukung Skor 4 (Unggul)',
    sha256Hash: 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789',
    nomorRegistrasiArsip: 'REG-MUTU-2026-021',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(21, 'Hasil Asesmen, Evaluasi & Audit', 'Rekapitulasi Kinerja BKD & Sertifikasi Pendidik DTPS')
  },

  // --- Kriteria 5: Keuangan, Sarana & Prasarana ---
  {
    id: 'dok-k5-01',
    elemenNomor: 26,
    kriteriaId: 5,
    kriteriaKode: 'K5',
    namaDokumen: 'Laporan Keuangan Teraudit Kantor Akuntan Publik (KAP) Opini WTP UPPS UNIMEN',
    namaFile: 'Laporan_Audit_KAP_WTP_Keuangan_Pascasarjana_2023_2025.pdf',
    ukuranFile: '7.8 MB',
    tanggalUnggah: '2026-01-25',
    jenisDokumen: 'Hasil Asesmen, Evaluasi & Audit',
    nomorSurat: '002/KAP-AUDIT/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Wakil Rektor II / Bagian Keuangan',
    pengunggahRole: 'Bendahara Pascasarjana',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Dr. Drs. Yunus Busa, M.Si.',
    tanggalVerifikasi: '2026-01-27',
    catatanVerifikasi: 'Opini Wajar Tanpa Pengecualian (WTP) 3 tahun berturut-turut. Alokasi dana operasional memadai Rp 18.5 Juta/mhs/tahun.',
    kontribusiSkor: 'Mendukung Skor 4 (Unggul)',
    sha256Hash: 'feedbeef12345678feedbeef12345678feedbeef12345678feedbeef12345678',
    nomorRegistrasiArsip: 'REG-MUTU-2026-026',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(26, 'Hasil Asesmen, Evaluasi & Audit', 'Laporan Keuangan Teraudit KAP Opini WTP')
  },
  {
    id: 'dok-k5-02',
    elemenNomor: 29,
    kriteriaId: 5,
    kriteriaKode: 'K5',
    namaDokumen: 'Sertifikat Kelayakan Laboratorium Pembelajaran Microteaching Digital & Smart Classroom',
    namaFile: 'Berita_Acara_Kelayakan_Smart_Classroom_dan_Lab_Microteaching.pdf',
    ukuranFile: '3.1 MB',
    tanggalUnggah: '2026-02-18',
    jenisDokumen: 'Pedoman & Standar Mutu',
    nomorSurat: '034/SARPRAS-PPs/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Kepala Unit Sarana Prasarana',
    pengunggahRole: 'Staf Sarpras',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Dr. Masnur, S.Pd., M.Pd.',
    tanggalVerifikasi: '2026-02-20',
    catatanVerifikasi: 'Fasilitas smart interactive board, audio-video recording studio, dan akses e-library ScienceDirect lengkap.',
    kontribusiSkor: 'Mendukung Skor 4 (Unggul)',
    sha256Hash: '1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b',
    nomorRegistrasiArsip: 'REG-MUTU-2026-029',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(29, 'Pedoman & Standar Mutu', 'Sertifikat Kelayakan Lab Microteaching & Smart Classroom')
  },

  // --- Kriteria 6: Pendidikan (Termasuk SPU-2) ---
  {
    id: 'dok-k6-01',
    elemenNomor: 45,
    kriteriaId: 6,
    kriteriaKode: 'K6',
    namaDokumen: 'Portofolio Asesmen Ketercapaian CPL Mata Kuliah Penciri Keilmuan SIMPRODI (SPU-2)',
    namaFile: 'Laporan_Asesmen_Ketercapaian_CPL_Mata_Kuliah_Penciri_SPU2.pdf',
    ukuranFile: '9.3 MB',
    tanggalUnggah: '2026-02-05',
    jenisDokumen: 'Hasil Asesmen, Evaluasi & Audit',
    nomorSurat: '025/CPL-MUTU/PPs/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Gugus Kendali Mutu S2 Dikdas',
    pengunggahRole: 'Tim Kurikulum OBE',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Dr. Masnur, S.Pd., M.Pd.',
    tanggalVerifikasi: '2026-02-08',
    catatanVerifikasi: 'Ketercapaian CPL dievaluasi secara realtime dengan skor rata-rata 3.85 / 4.00, seluruh MK penciri terpetakan.',
    kontribusiSkor: 'Syarat Perlu Unggul',
    sha256Hash: '9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba',
    nomorRegistrasiArsip: 'REG-SPU-2026-045',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(45, 'Hasil Asesmen, Evaluasi & Audit', 'Portofolio Asesmen Ketercapaian CPL Mata Kuliah Penciri (SPU-2)'),
    penilaianReviewer: {
      reviewerNama: 'Dr. Masnur, S.Pd., M.Pd.',
      reviewerRole: 'Asesor Internal LAMDIK Pascasarjana',
      tanggalPenilaian: '2026-02-09',
      komponenPenilaian: generatePemetaanRubrikDokumen(45, 'Hasil Asesmen, Evaluasi & Audit', 'Portofolio Asesmen Ketercapaian CPL Mata Kuliah Penciri (SPU-2)'),
      skorAkhirDokumen: 4.0,
      predikatDokumen: 'Unggul (Skor 4)',
      catatanKeseluruhan: 'Sistem SIMPRODI secara komprehensif mengkalkulasi CPMK dan CPL. 100% mata kuliah penciri keilmuan memiliki portofolio asesmen teruji.',
      sudahDinilai: true
    }
  },
  {
    id: 'dok-k6-02',
    elemenNomor: 32,
    kriteriaId: 6,
    kriteriaKode: 'K6',
    namaDokumen: 'Buku Dokumen Kurikulum OBE 2026 Berbasis KKNI Level 8 & Panduan RPS Terintegrasi Riset',
    namaFile: 'Dokumen_Kurikulum_OBE_2026_S2_Pendidikan_Dasar_UNIMEN.pdf',
    ukuranFile: '6.5 MB',
    tanggalUnggah: '2026-01-12',
    jenisDokumen: 'Pedoman & Standar Mutu',
    nomorSurat: '009/KUR-PPs/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Dr. Masnur, S.Pd., M.Pd.',
    pengunggahRole: 'Ketua Program Studi',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Dr. Drs. Yunus Busa, M.Si.',
    tanggalVerifikasi: '2026-01-15',
    catatanVerifikasi: 'Kurikulum mengakomodasi 4 Konsentrasi: Guru Kelas SD, Matematika-IPA SD, IPS-Bahasa SD, Kepemimpinan Sekolah.',
    kontribusiSkor: 'Mendukung Skor 4 (Unggul)',
    sha256Hash: '4a3b2c1d0e9f8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0a9b8c7d6e5f4a3b',
    nomorRegistrasiArsip: 'REG-MUTU-2026-032',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(32, 'Pedoman & Standar Mutu', 'Dokumen Kurikulum OBE 2026 Berbasis KKNI Level 8')
  },

  // --- Kriteria 7: Penelitian (Termasuk SPU-5) ---
  {
    id: 'dok-k7-01',
    elemenNomor: 51,
    kriteriaId: 7,
    kriteriaKode: 'K7',
    namaDokumen: 'Daftar Artikel Jurnal Bereputasi Internasional (Scopus/WoS) & Sinta 2 DTPS (SPU-5)',
    namaFile: 'Portofolio_Publikasi_Ilmiah_Bereputasi_DTPS_3Tahun_SPU5.pdf',
    ukuranFile: '11.2 MB',
    tanggalUnggah: '2026-01-30',
    jenisDokumen: 'Bukti Implementasi & Laporan Kinerja',
    nomorSurat: '031/LPPM-PUB/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Ketua LPPM UNIMEN',
    pengunggahRole: 'Admin Riset & Pengabdian',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Dr. Drs. Yunus Busa, M.Si.',
    tanggalVerifikasi: '2026-02-03',
    catatanVerifikasi: '69.2% DTPS (9 dari 13) terbukti mempublikasikan artikel bereputasi sebagai penulis pertama/korespondensi (target unggul 60%).',
    kontribusiSkor: 'Syarat Perlu Unggul',
    sha256Hash: '5566778899aabbccddeeff00112233445566778899aabbccddeeff0011223344',
    nomorRegistrasiArsip: 'REG-SPU-2026-051',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(51, 'Bukti Implementasi & Laporan Kinerja', 'Daftar Artikel Jurnal Bereputasi Internasional Scopus & Sinta 2 DTPS (SPU-5)'),
    penilaianReviewer: {
      reviewerNama: 'Dr. Masnur, S.Pd., M.Pd.',
      reviewerRole: 'Asesor Internal LAMDIK Pascasarjana',
      tanggalPenilaian: '2026-02-04',
      komponenPenilaian: generatePemetaanRubrikDokumen(51, 'Bukti Implementasi & Laporan Kinerja', 'Daftar Artikel Jurnal Bereputasi Internasional Scopus & Sinta 2 DTPS (SPU-5)'),
      skorAkhirDokumen: 4.0,
      predikatDokumen: 'Unggul (Skor 4)',
      catatanKeseluruhan: 'Publikasi dosen di Scopus Q1-Q3 dan Sinta 2 mencapai 69.2%, melampaui target syarat unggul (60%). Seluruh DOI dan indeksasi terverifikasi.',
      sudahDinilai: true
    }
  },
  {
    id: 'dok-k7-02',
    elemenNomor: 47,
    kriteriaId: 7,
    kriteriaKode: 'K7',
    namaDokumen: 'Roadmap Penelitian Payung Keilmuan S2 Pendidikan Dasar 2024-2029',
    namaFile: 'Roadmap_Penelitian_Keilmuan_S2_Pendidikan_Dasar_2024_2029.pdf',
    ukuranFile: '3.6 MB',
    tanggalUnggah: '2026-01-16',
    jenisDokumen: 'Pedoman & Standar Mutu',
    nomorSurat: '015/RIS-PPs/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Gugus Riset Pascasarjana',
    pengunggahRole: 'Koordinator Riset',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Ketua LPPM UNIMEN',
    tanggalVerifikasi: '2026-01-19',
    catatanVerifikasi: 'Roadmap riset jelas, terarah pada inovasi asesmen diagnostik, pembelajaran terdeferensiasi, dan kearifan lokal Enrekang.',
    kontribusiSkor: 'Mendukung Skor 4 (Unggul)',
    sha256Hash: '77889900112233445566778899aabbccddeeff00112233445566778899aabbcc',
    nomorRegistrasiArsip: 'REG-MUTU-2026-047',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(47, 'Pedoman & Standar Mutu', 'Roadmap Penelitian Payung Keilmuan S2 Dikdas')
  },

  // --- Kriteria 8: Pengabdian Kepada Masyarakat (PkM) ---
  {
    id: 'dok-k8-01',
    elemenNomor: 55,
    kriteriaId: 8,
    kriteriaKode: 'K8',
    namaDokumen: 'Laporan Integrasi PkM Berbasis Hasil Riset dengan Mitra KKG & MGMP Enrekang',
    namaFile: 'Laporan_Kinerja_PkM_Integrasi_Riset_Sekolah_Mitra_2025.pdf',
    ukuranFile: '4.8 MB',
    tanggalUnggah: '2026-02-12',
    jenisDokumen: 'Bukti Implementasi & Laporan Kinerja',
    nomorSurat: '048/PKM-PPs/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Koordinator PkM S2 Dikdas',
    pengunggahRole: 'Dosen Pembimbing Lapangan',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Dr. Masnur, S.Pd., M.Pd.',
    tanggalVerifikasi: '2026-02-15',
    catatanVerifikasi: '87.5% PkM dosen melibatkan mahasiswa aktif dan menghasilkan HKI modul ajar bagi guru SD pedesaan.',
    kontribusiSkor: 'Mendukung Skor 4 (Unggul)',
    sha256Hash: '99aabbccddeeff00112233445566778899aabbccddeeff001122334455667788',
    nomorRegistrasiArsip: 'REG-MUTU-2026-055',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(55, 'Bukti Implementasi & Laporan Kinerja', 'Laporan Integrasi PkM Berbasis Hasil Riset dengan Mitra KKG')
  },

  // --- Kriteria 9: Penjaminan Mutu (Termasuk SPU-3) ---
  {
    id: 'dok-k9-01',
    elemenNomor: 60,
    kriteriaId: 9,
    kriteriaKode: 'K9',
    namaDokumen: 'Laporan Komprehensif Audit Mutu Internal (AMI) & Risalah RTM Siklus PPEPP (SPU-3)',
    namaFile: 'Laporan_Audit_Mutu_Internal_dan_Risalah_RTM_Siklus_PPEPP_SPU3.pdf',
    ukuranFile: '7.3 MB',
    tanggalUnggah: '2026-02-08',
    jenisDokumen: 'Dokumen RTM & Bukti Peningkatan Mutu',
    nomorSurat: '028/L-AMI/LPM/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Gugus Kendali Mutu S2 Dikdas',
    pengunggahRole: 'Lead Auditor Internal',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Ketua LPM UNIMEN',
    tanggalVerifikasi: '2026-02-10',
    catatanVerifikasi: 'Siklus PPEPP 5 tahap terotomasi penuh di SIMPRODI. Seluruh temuan AMI ditindaklanjuti pada RTM berjenjang.',
    kontribusiSkor: 'Syarat Perlu Unggul',
    sha256Hash: 'aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899',
    nomorRegistrasiArsip: 'REG-SPU-2026-060',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(60, 'Dokumen RTM & Bukti Peningkatan Mutu', 'Laporan Audit Mutu Internal & Risalah RTM Siklus PPEPP (SPU-3)'),
    penilaianReviewer: {
      reviewerNama: 'Dr. Drs. Yunus Busa, M.Si.',
      reviewerRole: 'Auditor Mutu Pascasarjana',
      tanggalPenilaian: '2026-02-11',
      komponenPenilaian: generatePemetaanRubrikDokumen(60, 'Dokumen RTM & Bukti Peningkatan Mutu', 'Laporan Audit Mutu Internal & Risalah RTM Siklus PPEPP (SPU-3)'),
      skorAkhirDokumen: 4.0,
      predikatDokumen: 'Unggul (Skor 4)',
      catatanKeseluruhan: 'Siklus PPEPP SPMI terlaksana secara holistik berbasis TI (SIMPRODI). Seluruh 24 standar nasional dan 4 standar keunikan diaudit berkala.',
      sudahDinilai: true
    }
  },
  {
    id: 'dok-k9-02',
    elemenNomor: 58,
    kriteriaId: 9,
    kriteriaKode: 'K9',
    namaDokumen: 'Buku Kebijakan, Manual, Standar Mutu Pendidikan & Indikator Kinerja Utama (IKU) SPMI',
    namaFile: 'Buku_Pedoman_SPMI_24_Standar_SN_Dikti_dan_4_Standar_Tambahan.pdf',
    ukuranFile: '5.9 MB',
    tanggalUnggah: '2026-01-08',
    jenisDokumen: 'Pedoman & Standar Mutu',
    nomorSurat: '003/SPMI-LPM/2026',
    tautanDokumen: '#',
    pengunggahNama: 'Lembaga Penjaminan Mutu (LPM)',
    pengunggahRole: 'Pengembang SPMI',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
    verifikatorNama: 'Dr. Drs. Yunus Busa, M.Si.',
    tanggalVerifikasi: '2026-01-11',
    catatanVerifikasi: 'Memuat 24 standar nasional SN-Dikti dan 4 standar kepemimpinan pendidikan Islam berkemajuan.',
    kontribusiSkor: 'Mendukung Skor 4 (Unggul)',
    sha256Hash: 'ddeeff00112233445566778899aabbccddeeff00112233445566778899aabbccdd',
    nomorRegistrasiArsip: 'REG-MUTU-2026-058',
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(58, 'Pedoman & Standar Mutu', 'Buku Kebijakan SPMI & 28 Standar Mutu')
  }
];

export const INITIAL_RUBRIK_PENILAIAN: Record<number, RubrikPenilaianItem> = {
  // SPU-1 (Elemen 18)
  18: {
    elemenNomor: 18,
    skorTertarget: 4,
    indikatorKesesuaian: [
      {
        id: 'ind-18-1',
        deskripsi: '100% DTPS berkualifikasi akademik Doktor (S3) dari program pascasarjana terakreditasi/bereputasi',
        terpenuhi: true,
        buktiDokumenTerkait: 'Portofolio_Kualifikasi_Doktor_dan_Jabatan_Lektor_Kepala_DTPS_SPU1.pdf'
      },
      {
        id: 'ind-18-2',
        deskripsi: 'Terdapat minimal 2 DTPS yang memiliki jabatan akademik Lektor Kepala di bidang Pendidikan Dasar',
        terpenuhi: true,
        buktiDokumenTerkait: 'SK Jabatan Fungsional Kemendikbudristek 4 Dosen Lektor Kepala'
      },
      {
        id: 'ind-18-3',
        deskripsi: 'Kesesuaian bidang keahlian DTPS dengan visi keilmuan PS (Pedagogy, Kurikulum, Asesmen Dikdas)',
        terpenuhi: true,
        buktiDokumenTerkait: 'Matriks Kesesuaian Bidang Ilmu DTPS dengan Mata Kuliah Asuhan'
      },
      {
        id: 'ind-18-4',
        deskripsi: 'Terdapat program percepatan jabatan akademik Guru Besar yang teralokasi anggarannya',
        terpenuhi: true,
        buktiDokumenTerkait: 'SK Rektor tentang Insentif Percepatan Guru Besar UNIMEN'
      }
    ],
    catatanAsesor: 'Kualifikasi dosen sangat memadai. 13 DTPS seluruhnya bergelar Doktor dan 4 memiliki jabatan Lektor Kepala.',
    rekomendasiUntukSkor4: 'Pertahankan rasio dosen-mahasiswa ideal (1:12) dan terus dorong percepatan pengusulan 2 Guru Besar pada tahun 2026/2027.',
    kesimpulanHarkat: 'Harkat 4 (Melampaui Standar / Sangat Baik) - Syarat Perlu Unggul Terpenuhi 100%'
  },

  // SPU-2 (Elemen 45)
  45: {
    elemenNomor: 45,
    skorTertarget: 4,
    indikatorKesesuaian: [
      {
        id: 'ind-45-1',
        deskripsi: 'Tersedia dokumen pemetaan CPL ke CPMK secara rinci untuk seluruh mata kuliah kurikulum OBE',
        terpenuhi: true,
        buktiDokumenTerkait: 'Dokumen_Kurikulum_OBE_2026_S2_Pendidikan_Dasar_UNIMEN.pdf'
      },
      {
        id: 'ind-45-2',
        deskripsi: 'Asesmen CPL dilakukan pada minimal 20% mata kuliah penciri keilmuan dengan metode analitik valid',
        terpenuhi: true,
        buktiDokumenTerkait: 'Laporan_Asesmen_Ketercapaian_CPL_Mata_Kuliah_Penciri_SPU2.pdf'
      },
      {
        id: 'ind-45-3',
        deskripsi: 'Hasil asesmen CPL dianalisis berkala per semester dan dibahas dalam Rapat Tinjauan Manajemen',
        terpenuhi: true,
        buktiDokumenTerkait: 'Risalah RTM Semester Ganjil 2025/2026 Evaluasi CPL'
      },
      {
        id: 'ind-45-4',
        deskripsi: 'Adanya bukti sahih tindak lanjut perbaikan proses pembelajaran berbasis hasil asesmen CPL',
        terpenuhi: true,
        buktiDokumenTerkait: 'BAP Rekonstruksi RPS & Penambahan Bahan Ajar Diagnostik'
      }
    ],
    catatanAsesor: 'SIMPRODI telah mengintegrasikan kalkulasi CPL secara otomatis dari nilai tugas, ujian, dan portofolio riset.',
    rekomendasiUntukSkor4: 'Dokumentasikan portofolio karya mahasiswa terbaik dari setiap mata kuliah penciri keilmuan ke repositori digital terbuka.',
    kesimpulanHarkat: 'Harkat 4 (Melampaui Standar / Sangat Baik) - Skor Capaian 3.85 / 4.00'
  },

  // SPU-3 (Elemen 60)
  60: {
    elemenNomor: 60,
    skorTertarget: 4,
    indikatorKesesuaian: [
      {
        id: 'ind-60-1',
        deskripsi: 'UPPS/PS memiliki struktur kelembagaan penjaminan mutu internal yang mandiri, aktif, dan bersertifikasi',
        terpenuhi: true,
        buktiDokumenTerkait: 'SK Pengangkatan Gugus Kendali Mutu (GKM) Pascasarjana'
      },
      {
        id: 'ind-60-2',
        deskripsi: 'Siklus PPEPP dilaksanakan lengkap: Penetapan, Pelaksanaan, Evaluasi (AMI), Pengendalian (RTM), dan Peningkatan',
        terpenuhi: true,
        buktiDokumenTerkait: 'Laporan_Audit_Mutu_Internal_dan_Risalah_RTM_Siklus_PPEPP_SPU3.pdf'
      },
      {
        id: 'ind-60-3',
        deskripsi: 'Pelaksanaan seluruh siklus PPEPP didukung sistem informasi berbasis TI secara andal dan real-time',
        terpenuhi: true,
        buktiDokumenTerkait: 'Modul Penjaminan Mutu & AMI Digital pada SIMPRODI UNIMEN'
      },
      {
        id: 'ind-60-4',
        deskripsi: 'Terdapat bukti peningkatan mutu (Peningkatan/P4) standar pendidikan tinggi dari siklus sebelumnya',
        terpenuhi: true,
        buktiDokumenTerkait: 'Daftar Standar Mutu Baru Pasca-RTM 2025/2026'
      }
    ],
    catatanAsesor: 'Sistem SPMI PPEPP berjalan sangat efektif, bukti audit AMI dan risalah RTM terdokumentasi lengkap dan ditindaklanjuti.',
    rekomendasiUntukSkor4: 'Lakukan benchmarking SPMI ke universitas mitra berstatus akreditasi internasional.',
    kesimpulanHarkat: 'Harkat 4 (Melampaui Standar / Sangat Baik) - Skor Capaian 3.90 / 4.00'
  },

  // SPU-4 (Elemen 14)
  14: {
    elemenNomor: 14,
    skorTertarget: 4,
    indikatorKesesuaian: [
      {
        id: 'ind-14-1',
        deskripsi: 'Persentase mahasiswa memiliki publikasi di jurnal terakreditasi min Sinta 3 atau paten ≥ 25% sebagai penulis pertama',
        terpenuhi: true,
        buktiDokumenTerkait: 'Bukti_Publikasi_Karya_Inovatif_Mahasiswa_S2_Dikdas_SPU4.pdf'
      },
      {
        id: 'ind-14-2',
        deskripsi: 'Karya inovatif mahasiswa diadopsi oleh masyarakat, sekolah dasar mitra, atau dinas pendidikan setempat',
        terpenuhi: true,
        buktiDokumenTerkait: 'Surat Keterangan Adopsi Modul Model Pembelajaran oleh Dinas Dikbud'
      },
      {
        id: 'ind-14-3',
        deskripsi: 'Adanya rekognisi prestasi mahasiswa tingkat nasional atau internasional dalam 3 tahun terakhir',
        terpenuhi: true,
        buktiDokumenTerkait: 'Piagam Penghargaan Juara 1 Inovasi Media Pembelajaran Tingkat Nasional'
      }
    ],
    catatanAsesor: 'Capaian 37.5% mahasiswa memiliki publikasi Sinta 2/3 dan HKI melampaui batas ambang 25%.',
    rekomendasiUntukSkor4: 'Tingkatkan pendampingan penulisan artikel ilmiah kolaboratif dosen-mahasiswa untuk menembus jurnal bereputasi Scopus.',
    kesimpulanHarkat: 'Harkat 4 (Melampaui Standar / Sangat Baik) - Capaian 37.5% (Target Unggul 25%)'
  },

  // SPU-5 (Elemen 51)
  51: {
    elemenNomor: 51,
    skorTertarget: 4,
    indikatorKesesuaian: [
      {
        id: 'ind-51-1',
        deskripsi: 'Persentase DTPS memiliki publikasi di jurnal terakreditasi min Sinta 2 atau internasional Scopus/WoS ≥ 60%',
        terpenuhi: true,
        buktiDokumenTerkait: 'Portofolio_Publikasi_Ilmiah_Bereputasi_DTPS_3Tahun_SPU5.pdf'
      },
      {
        id: 'ind-51-2',
        deskripsi: 'Publikasi DTPS sebagai penulis pertama atau corresponding author sesuai bidang kepakaran pendidikan dasar',
        terpenuhi: true,
        buktiDokumenTerkait: 'Bukti Korespondensi & First Author Paper di Jurnal Terindeks Scopus'
      },
      {
        id: 'ind-51-3',
        deskripsi: 'Adanya sitasi publikasi DTPS yang terdokumentasi di Google Scholar dan Scopus',
        terpenuhi: true,
        buktiDokumenTerkait: 'Rekapitulasi Sitasi Google Scholar & H-index DTPS Pascasarjana'
      }
    ],
    catatanAsesor: '69.2% DTPS terbukti aktif mempublikasikan artikel di jurnal internasional dan nasional bereputasi.',
    rekomendasiUntukSkor4: 'Alokasikan reward publikasi Scopus Q1/Q2 untuk memicu konsistensi riset setiap tahun.',
    kesimpulanHarkat: 'Harkat 4 (Melampaui Standar / Sangat Baik) - Capaian 69.2% (Target Unggul 60%)'
  },

  // Elemen 1 (K1 - VMTS)
  1: {
    elemenNomor: 1,
    skorTertarget: 4,
    indikatorKesesuaian: [
      {
        id: 'ind-1-1',
        deskripsi: 'Visi keilmuan PS mencerminkan keunikan dan diferensiasi yang jelas di bidang Magister Pendidikan Dasar',
        terpenuhi: true,
        buktiDokumenTerkait: 'SK_Rektor_No_104_2024_VMTS_S2_Pendidikan_Dasar.pdf'
      },
      {
        id: 'ind-1-2',
        deskripsi: 'Visi keilmuan disusun bersama para pemangku kepentingan internal dan eksternal secara partisipatif',
        terpenuhi: true,
        buktiDokumenTerkait: 'Notula & Daftar Hadir FGD Penyusunan VMTS Bersama Dewan Guru & Pakar'
      },
      {
        id: 'ind-1-3',
        deskripsi: 'Tersedia dokumen Renstra dan Rencana Operasional dengan tahapan target yang terukur',
        terpenuhi: true,
        buktiDokumenTerkait: 'Renstra Pascasarjana UNIMEN 2024-2029'
      }
    ],
    catatanAsesor: 'Visi keilmuan sangat futuristik dan kontekstual dengan kebutuhan pendidikan di kawasan pedesaan berkeadaban.',
    rekomendasiUntukSkor4: 'Lakukan evaluasi pencapaian milestone Renstra tahunan secara tertulis.',
    kesimpulanHarkat: 'Harkat 4 (Melampaui Standar / Sangat Baik)'
  },

  // Elemen 32 (K6 - Kurikulum)
  32: {
    elemenNomor: 32,
    skorTertarget: 4,
    indikatorKesesuaian: [
      {
        id: 'ind-32-1',
        deskripsi: 'Kurikulum berbasis Outcome-Based Education (OBE) mengacu pada SN-Dikti dan KKNI Level 8 Magister',
        terpenuhi: true,
        buktiDokumenTerkait: 'Dokumen_Kurikulum_OBE_2026_S2_Pendidikan_Dasar_UNIMEN.pdf'
      },
      {
        id: 'ind-32-2',
        deskripsi: 'Struktur kurikulum memfasilitasi 4 jalur konsentrasi keilmuan dan Capstone Project Tesis berbasis publikasi',
        terpenuhi: true,
        buktiDokumenTerkait: 'Buku Pedoman Penulisan Tesis Capstone S2 Pendidikan Dasar'
      },
      {
        id: 'ind-32-3',
        deskripsi: 'RPS memuat rancangan pembelajaran inovatif berpusat pada mahasiswa (PBL, Case Method, STEAM)',
        terpenuhi: true,
        buktiDokumenTerkait: 'Kumpulan RPS Terverifikasi Pengembang Kurikulum'
      }
    ],
    catatanAsesor: 'Kurikulum OBE telah ditinjau bersama asosiasi HDPGSDI dan praktisi kepala sekolah.',
    rekomendasiUntukSkor4: 'Tingkatkan pembelajaran kolaboratif berbasis proyek riset lintas konsentrasi.',
    kesimpulanHarkat: 'Harkat 4 (Melampaui Standar / Sangat Baik)'
  }
};
