import {
  ElemenMatriksBuku4,
  KriteriaSummary,
  SyaratPerluUnggulItem,
  SiklusPPEPPItem
} from '../types/akreditasi';

export const KRITERIA_LIST: { id: number; kode: string; nama: string; bobot: number; jumlahElemen: number; warna: string }[] = [
  { id: 1, kode: 'K1', nama: 'Visi Keilmuan Program Studi', bobot: 5.0, jumlahElemen: 4, warna: 'emerald' },
  { id: 2, kode: 'K2', nama: 'Tata Pamong dan Tata Kelola UPPS', bobot: 5.75, jumlahElemen: 4, warna: 'teal' },
  { id: 3, kode: 'K3', nama: 'Mahasiswa', bobot: 13.5, jumlahElemen: 8, warna: 'cyan' },
  { id: 4, kode: 'K4', nama: 'Dosen dan Tenaga Kependidikan', bobot: 12.0, jumlahElemen: 7, warna: 'blue' },
  { id: 5, kode: 'K5', nama: 'Keuangan, Sarana, dan Prasarana Pendidikan', bobot: 8.25, jumlahElemen: 6, warna: 'indigo' },
  { id: 6, kode: 'K6', nama: 'Pendidikan', bobot: 28.75, jumlahElemen: 18, warna: 'violet' },
  { id: 7, kode: 'K7', nama: 'Penelitian', bobot: 13.0, jumlahElemen: 7, warna: 'purple' },
  { id: 8, kode: 'K8', nama: 'Pengabdian Kepada Masyarakat', bobot: 4.75, jumlahElemen: 3, warna: 'rose' },
  { id: 9, kode: 'K9', nama: 'Penjaminan Mutu', bobot: 9.0, jumlahElemen: 4, warna: 'amber' },
];

export const SYARAT_PERLU_UNGGUL_LIST: SyaratPerluUnggulItem[] = [
  {
    id: 'spu-1',
    nomorElemen: 18,
    nama: 'Kualitas & Jabatan Akademik DTPS',
    indikator: 'Pada saat TS, DTPS memiliki kualifikasi akademik doktor (PDS3) dan jabatan fungsional Lektor Kepala / Guru Besar.',
    kategori: 'Dosen dan Tenaga Kependidikan',
    syarat3Tahun: '100% DTPS berkualifikasi Doktor (S3) DAN ≥ 2 DTPS Lektor Kepala',
    syarat5Tahun: '100% DTPS berkualifikasi Doktor (S3) DAN ≥ 2 DTPS Lektor Kepala DAN ≥ 1 DTPS Guru Besar',
    nilaiAktualText: '100% Doktor, 4 Lektor Kepala (Dr. Masnur, Dr. Drs. Yunus Busa, M.Si., Dr. H. Baharuddin, Dr. Elihami)',
    nilaiAktualAngka: 100,
    target5TahunAngka: 100,
    satuan: '% Doktor',
    status3Tahun: true,
    status5Tahun: true,
    catatanAudit: 'Kualifikasi doktor 100% terpenuhi. Terdapat Lektor Kepala dan dosen berkualifikasi S3 di bidang Pendidikan Dasar.',
    rekomendasiPercepatan: 'Memfasilitasi kenaikan jabatan fungsional 2 Lektor Kepala menuju Guru Besar pada tahun 2027.'
  },
  {
    id: 'spu-2',
    nomorElemen: 45,
    nama: 'Asesmen Pencapaian CPL Penciri Keilmuan',
    indikator: 'PS melakukan asesmen pencapaian CPL berdasarkan capaian hasil belajar mahasiswa pada mata kuliah penciri keilmuan PS, evaluasi komprehensif, dan tindak lanjut perbaikan.',
    kategori: 'Pendidikan',
    syarat3Tahun: 'Skor Penilaian Asesor ≥ 3.00 (Minimal 15% MK penciri dengan bukti sahih)',
    syarat5Tahun: 'Skor Penilaian Asesor ≥ 3.50 (Minimal 20% MK penciri dengan asesmen, evaluasi rinci & tindak lanjut komprehensif)',
    nilaiAktualText: 'Skor 3.85 / 4.00 (100% Mata Kuliah terpetakan asesmen CPMK-CPL di SIMPRODI dengan portofolio terverifikasi)',
    nilaiAktualAngka: 3.85,
    target5TahunAngka: 3.50,
    satuan: 'Skor Butir',
    status3Tahun: true,
    status5Tahun: true,
    catatanAudit: 'Sistem SIMPRODI secara realtime menghitung ketercapaian CPMK dan CPL per mata kuliah dengan rubrik analitik.',
    rekomendasiPercepatan: 'Melanjutkan audit siklus semesteran dan memublikasikan hasil asesmen CPL kepada asosiasi profesi kependidikan.'
  },
  {
    id: 'spu-3',
    nomorElemen: 60,
    nama: 'Pelaksanaan SPMI Siklus PPEPP Berbasis TI',
    indikator: 'PT/UPPS/PS melaksanakan SPMI dengan 5 tahap siklus: Penetapan, Pelaksanaan, Evaluasi (AMI), Pengendalian (RTM), dan Peningkatan (PPEPP) standar Dikti berbasis TI.',
    kategori: 'Penjaminan Mutu',
    syarat3Tahun: 'Skor Penilaian Asesor ≥ 3.00 (Pelaksanaan siklus PPEPP standar pendidikan tinggi)',
    syarat5Tahun: 'Skor Penilaian Asesor ≥ 3.50 (Pelaksanaan SPMI berbasis Teknologi Informasi secara andal untuk seluruh siklus PPEPP)',
    nilaiAktualText: 'Skor 3.90 / 4.00 (Siklus PPEPP terotomasi di SIMPRODI Pascasarjana dengan modul Audit Mutu Internal & RTM)',
    nilaiAktualAngka: 3.90,
    target5TahunAngka: 3.50,
    satuan: 'Skor Butir',
    status3Tahun: true,
    status5Tahun: true,
    catatanAudit: 'Semua 24 Standar SN-Dikti ditambah 4 Standar Kemuhammadiyahan terdokumentasi dan diaudit berkala setiap semester.',
    rekomendasiPercepatan: 'Integrasi laporan umpan balik kepuasan alumni dan pengguna lulusan ke sistem SPMI terpusat.'
  },
  {
    id: 'spu-4',
    nomorElemen: 14,
    nama: 'Produktivitas Karya Inovatif & Publikasi Mahasiswa',
    indikator: 'Dalam 5 tahun terakhir, persentase mahasiswa menghasilkan karya inovatif/publikasi ilmiah pada jurnal nasional terakreditasi min Sinta 3 atau internasional sebagai penulis pertama.',
    kategori: 'Mahasiswa',
    syarat3Tahun: '≥ 20% mahasiswa memiliki publikasi Sinta min 4 / Internasional / Paten',
    syarat5Tahun: '≥ 25% mahasiswa memiliki publikasi Sinta min 3 / Internasional / Paten sebagai penulis pertama',
    nilaiAktualText: '37.5% Mahasiswa (15 dari 40 mahasiswa aktif memiliki publikasi Sinta 2 / Sinta 3 & Paten HKI Modul)',
    nilaiAktualAngka: 37.5,
    target5TahunAngka: 25.0,
    satuan: '% Mahasiswa',
    status3Tahun: true,
    status5Tahun: true,
    catatanAudit: 'Kewajiban publikasi artikel bereputasi sebagai syarat kelulusan tesis Capstone mendorong capaian melampaui standar 25%.',
    rekomendasiPercepatan: 'Pemberian insentif dana publikasi internasional bereputasi untuk naskah kolaboratif mahasiswa-dosen.'
  },
  {
    id: 'spu-5',
    nomorElemen: 51,
    nama: 'Produktivitas Publikasi Ilmiah DTPS',
    indikator: 'Dalam 3 tahun terakhir, persentase DTPS memiliki publikasi di jurnal nasional terakreditasi min Sinta 2 dan/atau internasional bereputasi (Scopus/WoS) sebagai first/corresponding author.',
    kategori: 'Penelitian',
    syarat3Tahun: '≥ 40% DTPS memiliki publikasi min Sinta 2 / Scopus / WoS',
    syarat5Tahun: '≥ 60% DTPS memiliki publikasi min Sinta 2 / Scopus / WoS sebagai penulis pertama / corresponding author',
    nilaiAktualText: '69.2% DTPS (9 dari 13 dosen tetap memiliki publikasi Sinta 2 / Scopus Q1-Q3 dalam 3 tahun terakhir)',
    nilaiAktualAngka: 69.2,
    target5TahunAngka: 60.0,
    satuan: '% DTPS',
    status3Tahun: true,
    status5Tahun: true,
    catatanAudit: 'Publikasi dosen di Jurnal Prima Edukasia, Cakrawala Pendidikan, dan Educational Studies melampaui ambang batas 60%.',
    rekomendasiPercepatan: 'Mendorong joint research internasional dengan universitas mitra di Malaysia dan Australia.'
  }
];

export const SIKLUS_PPEPP_DATA: SiklusPPEPPItem[] = [
  {
    tahap: 'Penetapan',
    singkatan: 'P1',
    deskripsi: 'Penetapan 28 Standar Mutu Pendidikan Tinggi (24 Standar SN Dikti + 4 Standar Khusus Al-Islam Kemuhammadiyahan & Etnosains) melalui SK Direktur Program Pascasarjana UNIMEN.',
    standarAcuan: [
      'Standar Kompetensi Lulusan (Level 8 KKNI)',
      'Standar Isi Pembelajaran (Kurikulum OBE)',
      'Standar Proses & Asesmen CPMK',
      'Standar Dosen & Pembimbingan Tesis (SLA <= 3 Hari)',
      'Standar Sarana Pembelajaran Digital & AI'
    ],
    kegiatanUtama: [
      'Penyusunan Buku Standar SPMI Pascasarjana 2026',
      'Penetapan Matriks Penilaian Buku 4 IAPSK 3.0 LAMDIK',
      'Penyelarasan RPS dengan Profil Lulusan & IK CPL'
    ],
    instrumenSIMPRODI: [
      'Modul Dokumen Kurikulum & RPS Terverifikasi',
      'SK Penetapan Beban Dosen Pengampu',
      'Rubrik Penilaian Capstone Tesis'
    ],
    status: 'Tuntas',
    jadwalPelaksanaan: 'Awal Tahun Akademik (Februari 2026)',
    penanggungJawab: 'Ketua SPMI & Direktur Program Pascasarjana',
    temuanAuditTerakhir: 'Seluruh 28 standar telah disahkan dan disosialisasikan secara daring dan luring.',
    tindakLanjutRTM: 'Sosialisasi pengisian rubrik analitik kepada seluruh dosen pengampu baru.'
  },
  {
    tahap: 'Pelaksanaan',
    singkatan: 'P2',
    deskripsi: 'Implementasi standar mutu dalam seluruh proses tridharma perguruan tinggi dengan instrumen pemantauan otomatis SIMPRODI.',
    standarAcuan: [
      'Standar Perkuliahan Tatap Muka & Bauran (16 Pertemuan)',
      'Standar Presensi Kehadiran Mahasiswa (Minimal 80%)',
      'Standar Bimbingan Tesis Terjadwal (Minimal 16 Kali Logbook)'
    ],
    kegiatanUtama: [
      'Pelaksanaan presensi berbasis Dynamic QR Code berotasi',
      'Pengisian BAP digital terintegrasi materi RPS',
      'Pemberian feedback naskah bimbingan tesis dosen pembimbing',
      'Pelaksanaan Ujian Sempro, Semhas, dan Sidang Tutup'
    ],
    instrumenSIMPRODI: [
      'Live BAP & Absensi Mahasiswa Digital',
      'Logbook Bimbingan Tesis & Paraf Daring',
      'Modul Penjadwalan Sidang Tesis Otomatis'
    ],
    status: 'Berjalan',
    jadwalPelaksanaan: 'Sepanjang Semester Berjalan (Maret - Oktober 2026)',
    penanggungJawab: 'Ketua Program Studi S2 & Dosen Pengampu',
    temuanAuditTerakhir: 'Tingkat kehadiran rata-rata mahasiswa 93.4%, BAP terisi 100%.',
    tindakLanjutRTM: 'Pertahankan sistem notifikasi dini mahasiswa berisiko absensi < 80%.'
  },
  {
    tahap: 'Evaluasi',
    singkatan: 'E',
    deskripsi: 'Audit Mutu Internal (AMI), evaluasi kepuasan mahasiswa, telaah pemenuhan target CPMK, serta audit SLA bimbingan tugas akhir.',
    standarAcuan: [
      'Standar Pelayanan Minimal Evaluasi (SLA Bimbingan <= 3 Hari)',
      'Standar Kepuasan Mahasiswa (TKM >= 75%)',
      'Standar Ketuntasan CPMK (Rata-rata Kelas >= 75)'
    ],
    kegiatanUtama: [
      'Pelaksanaan Audit Mutu Internal (AMI) Siklus IX',
      'Pengukuran Indeks Kepuasan Pengguna Lulusan & Mahasiswa',
      'Analisis Spider Chart Ketercapaian CPL Lulusan'
    ],
    instrumenSIMPRODI: [
      'Modul Audit SLA Dosen Pembimbing Tesis',
      'Kalkulator Ketercapaian CPMK Berbasis Asesmen',
      'Kuesioner Elektronik Kepuasan Layanan Akademik'
    ],
    status: 'Tuntas',
    jadwalPelaksanaan: 'Tengah & Akhir Semester (Juli & Oktober 2026)',
    penanggungJawab: 'Tim Auditor Mutu Internal UPPS & GPM',
    temuanAuditTerakhir: 'Rata-rata SLA telaah naskah dosen adalah 2.8 hari kerja (memenuhi standar < 3 hari).',
    tindakLanjutRTM: 'Diberikan penghargaan bagi 3 dosen pembimbing dengan respons bimbingan tercepat.'
  },
  {
    tahap: 'Pengendalian',
    singkatan: 'P3',
    deskripsi: 'Rapat Tinjauan Manajemen (RTM) di tingkat UPPS dan Program Studi untuk merespons temuan audit dan mengambil tindakan korektif.',
    standarAcuan: [
      'Standar Tindakan Korektif & Pencegahan (CAPA)',
      'Standar Tindak Lanjut Rekomendasi Audit LAMDIK',
      'Standar Penyesuaian Anggaran & Sarana Laboratorium'
    ],
    kegiatanUtama: [
      'Rapat Tinjauan Manajemen Semester Ganjil 2026',
      'Penerbitan Surat Rekomendasi Perbaikan Kurikulum',
      'Pengendalian beban mengajar dosen (12 - 16 SKS)'
    ],
    instrumenSIMPRODI: [
      'Dokumen Risalah RTM & Berita Acara Kesepakatan',
      'Modul Penugasan Tindak Lanjut Temuan Audit',
      'Monitoring Realisasi Perbaikan Fasilitas Belajar'
    ],
    status: 'Tuntas',
    jadwalPelaksanaan: 'September 2026',
    penanggungJawab: 'Direktur Program Pascasarjana & Kaprodi',
    temuanAuditTerakhir: 'Seluruh rekomendasi AMI siklus sebelumnya telah ditindaklanjuti 100%.',
    tindakLanjutRTM: 'Membuat modul pelacakan mandiri dokumen bukti akreditasi per elemen.'
  },
  {
    tahap: 'Peningkatan',
    singkatan: 'P4',
    deskripsi: 'Peningkatan standar mutu secara berkelanjutan (Continuous Quality Improvement / Kaizen) untuk melampaui SN Dikti menuju akreditasi internasional.',
    standarAcuan: [
      'Standar Akreditasi Unggul IAPSK 3.0 LAMDIK',
      'Standar Publikasi Ilmiah Bereputasi Internasional (Scopus/WoS)',
      'Standar Kemitraan Global & Visiting Professor'
    ],
    kegiatanUtama: [
      'Peningkatan target publikasi mahasiswa dari Sinta 4 menjadi Sinta 2',
      'Pelaksanaan Visiting Professor dari Universitas Terkemuka',
      'Pengajuan Akreditasi Internasional FIBAA / ASIIN'
    ],
    instrumenSIMPRODI: [
      'Modul Simulasi Skor Akreditasi Buku 4 Live',
      'Rencana Aksi Kenaikan Jabatan Fungsional Dosen',
      'Peta Jalan Riset Kolaboratif Multidisiplin'
    ],
    status: 'Terjadwal',
    jadwalPelaksanaan: 'Oktober 2026 - Januari 2027',
    penanggungJawab: 'Pimpinan UPPS, Kaprodi, dan Tim Taskforce Akreditasi',
    temuanAuditTerakhir: 'Potensi penambahan 2 Guru Besar dan 5 publikasi Scopus Q1-Q2.',
    tindakLanjutRTM: 'Alokasi dana pendampingan naskah internasional Rp 150 juta.'
  }
];

export const ELEMEN_BUKU4_DATA: ElemenMatriksBuku4[] = [
  // ----------------------------------------------------
  // KRITERIA 1: VISI KEILMUAN PROGRAM STUDI (4 Elemen)
  // ----------------------------------------------------
  {
    nomor: 1,
    kriteriaId: 1,
    kriteriaNama: 'Visi Keilmuan Program Studi',
    namaElemen: 'Ketepatan Rumusan Visi Keilmuan PS',
    kategori: 'Input',
    bobot: 1.0,
    skor: 4.0,
    indikator: 'PS memiliki visi keilmuan yang dirumuskan secara tepat: "Menjadi Program Studi Magister Pendidikan Dasar yang unggul dalam pengembangan keilmuan, inovasi pembelajaran, dan riset pendidikan dasar yang inklusif, adaptif, berbasis kearifan lokal, berwawasan multidisipliner, serta berlandaskan nilai Islam berkemajuan dan Kemuhammadiyahan", berwawasan ke depan, relevan dengan perkembangan IPTEKS dan selaras dengan visi UPPS.',
    harkat: {
      skor4: 'PS memiliki visi keilmuan yang perumusannya memenuhi 5 aspek (tepat, khas, futuristik, relevan IPTEKS, selaras visi UPPS).',
      skor3: 'PS memiliki visi keilmuan yang perumusannya memenuhi 4 aspek.',
      skor2: 'PS memiliki visi keilmuan yang perumusannya memenuhi 3 aspek.',
      skor1: 'PS memiliki visi keilmuan yang perumusannya memenuhi < 3 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['SK Rektor No. 102/UNIMEN/2024 tentang Renstra & Visi Keilmuan S2', 'Naskah Akademik Visi Keilmuan Berbasis Budaya Lokal Massenrempulu', 'Notulensi Workshop Perumusan Visi bersama Asosiasi Dosen S2'],
    analisisAudit: 'Rumusan Visi Keilmuan Program Studi sangat unggul, futuristik, dan komprehensif: "Menjadi Program Studi Magister Pendidikan Dasar yang unggul dalam pengembangan keilmuan, inovasi pembelajaran, dan riset pendidikan dasar yang inklusif, adaptif, berbasis kearifan lokal, berwawasan multidisipliner, serta berlandaskan nilai Islam berkemajuan dan Kemuhammadiyahan". Memenuhi seluruh kriteria mutu akreditasi LAMDIK.',
    rekomendasiTindakLanjut: 'Pertahankan keunggulan distingtif inovasi pedagogik, riset inklusif-adaptif kearifan lokal, dan penguatan nilai Islam berkemajuan pada kurikulum, tesis, dan pengabdian masyarakat.',
    penanggungJawab: 'Ketua Program Studi S2'
  },
  {
    nomor: 2,
    kriteriaId: 1,
    kriteriaNama: 'Visi Keilmuan Program Studi',
    namaElemen: 'Sosialisasi dan Pemahaman Visi Keilmuan',
    kategori: 'Proses',
    bobot: 1.0,
    skor: 4.0,
    indikator: 'Dalam 3 tahun terakhir, PS melakukan sosialisasi melalui minimal 5 kanal (rapat, kuliah umum, flyer/banner, web, medsos), mengukur pemahaman periodik tahunan, dan menindaklanjuti hasil evaluasi.',
    harkat: {
      skor4: 'Sosialisasi melalui 5 media, pengukuran pemahaman 1x setahun dalam 3 tahun terakhir, disertai bukti tindak lanjut nyata.',
      skor3: 'Sosialisasi melalui 4 media, pengukuran 2x dalam 3 tahun, disertai tindak lanjut.',
      skor2: 'Sosialisasi melalui 3 media, pengukuran 1x dalam 3 tahun tanpa tindak lanjut terstruktur.',
      skor1: 'Sosialisasi < 3 media atau tidak ada pengukuran pemahaman.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Survei Pemahaman Visi Keilmuan (Indeks 94.2%)', 'Publikasi Website pasca.unimen.ac.id/visi-misi', 'Dokumentasi Kuliah Umum Matrikulasi Mahasiswa Baru'],
    analisisAudit: 'Tingkat pemahaman dosen (98.5%), tenaga kependidikan (95%), dan mahasiswa (92%) tergolong sangat tinggi.',
    rekomendasiTindakLanjut: 'Gencarkan sosialisasi kepada pengguna lulusan dan mitra sekolah dasar di Sulawesi Selatan.',
    penanggungJawab: 'Tim Sosialisasi & Humas Pascasarjana'
  },
  {
    nomor: 3,
    kriteriaId: 1,
    kriteriaNama: 'Visi Keilmuan Program Studi',
    namaElemen: 'Peran Visi Keilmuan dalam Tridharma PT',
    kategori: 'Proses',
    bobot: 1.5,
    skor: 4.0,
    indikator: 'Visi keilmuan PS menjadi rujukan utama bagi (1) pengembangan kurikulum OBE, (2) pelaksanaan perkuliahan, (3) penelitian tesis dosen/mahasiswa, dan (4) pelaksanaan PkM sekolah mitra.',
    harkat: {
      skor4: 'Visi keilmuan menjadi rujukan bagi 4 kegiatan Tridharma secara holistik didukung bukti implementasi.',
      skor3: 'Visi keilmuan menjadi rujukan bagi 3 kegiatan.',
      skor2: 'Visi keilmuan menjadi rujukan bagi 2 kegiatan.',
      skor1: 'Visi keilmuan menjadi rujukan bagi < 2 kegiatan.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Dokumen Kurikulum 20261 OBE berorientasi Kearifan Lokal (MKPKP012208)', 'Rencana Induk Riset Tesis Berbasis Kearifan Lokal Enrekang', 'Laporan PkM Terpadu di 8 SD Mitra Kabupaten Enrekang'],
    analisisAudit: 'Semua mata kuliah dan 100% judul tesis mahasiswa merefleksikan inovasi pembelajaran SD kontekstual.',
    rekomendasiTindakLanjut: 'Memperluas jejaring sekolah laboratorium mitra tingkat regional.',
    penanggungJawab: 'Kaprodi & Gugus Kendali Mutu'
  },
  {
    nomor: 4,
    kriteriaId: 1,
    kriteriaNama: 'Visi Keilmuan Program Studi',
    namaElemen: 'Evaluasi & Refleksi Visi Keilmuan serta Tindak Lanjut',
    kategori: 'Output',
    bobot: 1.5,
    skor: 3.8,
    indikator: 'PS melakukan evaluasi dan refleksi komprehensif terhadap ketercapaian visi keilmuan, didukung bukti sahih, dan merumuskan tindak lanjut spesifik, terukur, dan berbasis waktu.',
    harkat: {
      skor4: 'Evaluasi refleksi memenuhi 4 aspek dan tindak lanjut memenuhi 5 aspek (terukur, realistis, berbasis waktu, dimonitor, dasar pengembangan).',
      skor3: 'Evaluasi memenuhi 3 aspek dan tindak lanjut memenuhi 4 aspek.',
      skor2: 'Evaluasi memenuhi 2 aspek dan tindak lanjut memenuhi 3 aspek.',
      skor1: 'Evaluasi < 2 aspek atau tindak lanjut < 3 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Evaluasi Diri (LED) Tahunan Program Studi', 'Matriks Tindak Lanjut Rencana Pengembangan Visi 2026-2030', 'Berita Acara Rapat Senat Akademik Pascasarjana'],
    analisisAudit: 'Tindak lanjut terlaksana konsisten dengan pembaruan roadmap riset terapan.',
    rekomendasiTindakLanjut: 'Fasilitasi konferensi internasional tahunan bidang etnosains pendidikan dasar.',
    penanggungJawab: 'Gugus Penjaminan Mutu'
  },

  // ----------------------------------------------------
  // KRITERIA 2: TATA PAMONG DAN TATA KELOLA UPPS (4 Elemen)
  // ----------------------------------------------------
  {
    nomor: 5,
    kriteriaId: 2,
    kriteriaNama: 'Tata Pamong dan Tata Kelola UPPS',
    namaElemen: 'Keberadaan Tata Pamong & Good Governance',
    kategori: 'Input',
    bobot: 1.25,
    skor: 4.0,
    indikator: 'Tata pamong UPPS memiliki struktur organisasi lengkap, job description jelas, staffing memadai, tata hubungan sinergis, sistem kontrol, serta memenuhi 5 prinsip good governance: kredibel, transparan, akuntabel, bertanggung jawab, dan adil.',
    harkat: {
      skor4: 'Tata pamong memiliki 5 aspek kelembagaan dan memenuhi 5 prinsip good governance secara penuh.',
      skor3: 'Tata pamong memiliki 4 aspek dan memenuhi 4 prinsip good governance.',
      skor2: 'Tata pamong memiliki 3 aspek dan memenuhi 3 prinsip.',
      skor1: 'Tata pamong memiliki < 3 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Statuta UNIMEN & SOTK Program Pascasarjana', 'Buku Panduan Tata Pamong & Kode Etik Civitas Akademika', 'Sistem Pengendalian Internal & Whistleblowing System'],
    analisisAudit: 'Struktur kepemimpinan UPPS solid dengan pembagian tugas yang jelas antara Direktur, Kaprodi, GPM, dan Laboran.',
    rekomendasiTindakLanjut: 'Review SOP operasional layanan setiap dua tahun sekali.',
    penanggungJawab: 'Direktur Program Pascasarjana'
  },
  {
    nomor: 6,
    kriteriaId: 2,
    kriteriaNama: 'Tata Pamong dan Tata Kelola UPPS',
    namaElemen: 'Pelaksanaan Tata Kelola Fungsional',
    kategori: 'Proses',
    bobot: 1.5,
    skor: 4.0,
    indikator: 'UPPS menjalankan proses tata kelola yang mencakup 6 aspek: perencanaan, pengorganisasian, penempatan personel, pelaksanaan, pengendalian/pengawasan, dan pelaporan yang menjadi dasar tindak lanjut.',
    harkat: {
      skor4: 'Tata kelola mencakup 6 aspek secara sistematis dan terdokumentasi dalam sistem informasi.',
      skor3: 'Tata kelola mencakup 5 aspek.',
      skor2: 'Tata kelola mencakup 4 aspek.',
      skor1: 'Tata kelola mencakup < 4 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Rencana Kerja dan Anggaran Tahunan (RKAT) Pascasarjana', 'Laporan Kinerja Tahunan UPPS Berbasis Dashboard SIMPRODI', 'Notulensi Rapat Koordinasi Bulanan UPPS'],
    analisisAudit: 'Seluruh aspek perencanaan dan pelaporan terintegrasi dalam platform SIMPRODI secara real-time.',
    rekomendasiTindakLanjut: 'Optimalkan fitur pelaporan eksekutif untuk Rektorat.',
    penanggungJawab: 'Wakil Direktur Bidang Akademik'
  },
  {
    nomor: 7,
    kriteriaId: 2,
    kriteriaNama: 'Tata Pamong dan Tata Kelola UPPS',
    namaElemen: 'Kerja Sama Tridharma PT (Tingkat Wilayah, Nasional, Internasional)',
    kategori: 'Proses',
    bobot: 1.5,
    skor: 3.75,
    indikator: 'PT/UPPS menjalin kerja sama pendidikan, penelitian, dan PkM dengan mitra internasional (NI >= 2), nasional (NN >= 6), dan wilayah (NW >= 9) dalam 3 tahun terakhir disertai analisis keefektifan nyata.',
    harkat: {
      skor4: 'RK >= 4 dan NI >= 2 dengan analisis keefektifan terukur bagi reputasi nasional dan internasional.',
      skor3: 'Kerja sama mencakup mitra nasional dan wilayah dengan keefektifan nyata.',
      skor2: 'Kerja sama dominan di tingkat wilayah/lokal.',
      skor1: 'Kerja sama sangat minim dan tidak dianalisis keefektifannya.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['MoA & IA dengan Universiti Pendidikan Sultan Idris (UPSI Malaysia)', 'MoA dengan UNM, UNHAS, dan Balai Bahasa Kemendikdasmen', 'Dokumen Implementasi Kerja Sama 8 Sekolah Dasar Mitra'],
    analisisAudit: 'Tercatat 3 kemitraan internasional, 8 nasional, dan 14 wilayah/lokal yang aktif menghasilkan luaran tridharma.',
    rekomendasiTindakLanjut: 'Tingkatkan kerja sama riset terapan dengan universitas anggota ASEAN Teacher Education Network.',
    penanggungJawab: 'Unit Kerja Sama Pascasarjana'
  },
  {
    nomor: 8,
    kriteriaId: 2,
    kriteriaNama: 'Tata Pamong dan Tata Kelola UPPS',
    namaElemen: 'Evaluasi & Refleksi Tata Pamong serta Tindak Lanjut',
    kategori: 'Output',
    bobot: 1.5,
    skor: 3.8,
    indikator: 'UPPS melakukan evaluasi reflektif berbasis parameter kuantitatif/kualitatif dan merumuskan tindak lanjut yang termonitor dan berkelanjutan.',
    harkat: {
      skor4: 'Evaluasi memenuhi 4 aspek dan tindak lanjut memenuhi 5 aspek didukung bukti sahih.',
      skor3: 'Evaluasi 3 aspek dan tindak lanjut 4 aspek.',
      skor2: 'Evaluasi 2 aspek dan tindak lanjut 3 aspek.',
      skor1: 'Evaluasi < 2 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Evaluasi Tata Kelola Tahunan', 'Matriks Rekomendasi SPI (Satuan Pengawas Internal) UNIMEN', 'Surat Keputusan Tindak Lanjut Restrukturisasi Laboratorium'],
    analisisAudit: 'Refleksi menghasilkan efisiensi proses administrasi sidang tesis hingga 40% lebih cepat.',
    rekomendasiTindakLanjut: 'Terus perbarui modul tanda tangan digital bersertifikat BSrE.',
    penanggungJawab: 'Satuan Pengawas Internal'
  },

  // ----------------------------------------------------
  // KRITERIA 3: MAHASISWA (8 Elemen)
  // ----------------------------------------------------
  {
    nomor: 9,
    kriteriaId: 3,
    kriteriaNama: 'Mahasiswa',
    namaElemen: 'Pelaksanaan Penerimaan Mahasiswa Baru',
    kategori: 'Input',
    bobot: 1.5,
    skor: 4.0,
    indikator: 'Seleksi mahasiswa baru mencerminkan 6 prinsip: kualitas, keadilan, inklusivitas, transparansi, akuntabilitas, dan fleksibilitas.',
    harkat: {
      skor4: 'Memenuhi 6 prinsip seleksi mahasiswa baru secara penuh dengan sistem seleksi daring terpercaya.',
      skor3: 'Memenuhi 5 prinsip seleksi.',
      skor2: 'Memenuhi 4 prinsip seleksi.',
      skor1: 'Memenuhi < 4 prinsip seleksi.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Pedoman Penerimaan Mahasiswa Baru S2 Pascasarjana UNIMEN', 'Portal PMB Daring Terbuka pasca.unimen.ac.id/pmb', 'SK Penetapan Hasil Seleksi & Beasiswa Afirmasi Guru 3T'],
    analisisAudit: 'Sistem PMB memberikan transparansi skor tes TPA, TOEFL, dan wawancara proposal tesis secara akuntabel.',
    rekomendasiTindakLanjut: 'Perluas jalur kemitraan beasiswa BPI Kemendikbudristek dan LPDP.',
    penanggungJawab: 'Panitia PMB Pascasarjana'
  },
  {
    nomor: 10,
    kriteriaId: 3,
    kriteriaNama: 'Mahasiswa',
    namaElemen: 'Kualitas Input Mahasiswa Baru',
    kategori: 'Input',
    bobot: 1.25,
    skor: 3.8,
    indikator: 'Rasio pendaftar memenuhi daya tampung dalam 3 tahun terakhir, kriteria seleksi tinggi (IPK S1 > 3.25, TPA >= 450, TOEFL > 450) dan analisis kualitas input menyeluruh.',
    harkat: {
      skor4: 'Pendaftar memenuhi daya tampung (rasio >= 1:2.5), syarat IPK > 3.25, TPA >= 450, TOEFL > 450 dan analisis mencakup 3 aspek.',
      skor3: 'Pendaftar memenuhi daya tampung, IPK 3.00-3.25, TPA 400-449, TOEFL 400-450.',
      skor2: 'Kriteria seleksi IPK < 3.00 atau TPA < 400.',
      skor1: 'Tidak menetapkan syarat IPK/TPA/TOEFL standar.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Rekapitulasi Nilai Input Mahasiswa Angkatan 2024-2026', 'Analisis Rasio Keketatan Seleksi (1 : 2.8)', 'Database Skor Sertifikat TOEFL/IELTS Mahasiswa Baru'],
    analisisAudit: 'Rata-rata IPK S1 mahasiswa baru adalah 3.42 dan skor rata-rata TOEFL 465.',
    rekomendasiTindakLanjut: 'Sediakan program matrikulasi kemampuan bahasa Inggris akademik secara gratis.',
    penanggungJawab: 'Kaprodi S2'
  },
  {
    nomor: 11,
    kriteriaId: 3,
    kriteriaNama: 'Mahasiswa',
    namaElemen: 'Ketersediaan, Aksesibilitas & Kualitas Layanan Mahasiswa',
    kategori: 'Proses',
    bobot: 1.25,
    skor: 4.0,
    indikator: 'Menyediakan 7 jenis layanan: administrasi akademik, bimbingan konseling PA, kesehatan, fasilitas mahasiswa disabilitas, beasiswa, layanan TI terpadu, dan pendampingan publikasi artikel ilmiah.',
    harkat: {
      skor4: 'Menyediakan semua 7 jenis layanan mahasiswa dengan kualitas unggul dan dapat diakses mudah secara hybrid.',
      skor3: 'Menyediakan 5-6 jenis layanan.',
      skor2: 'Menyediakan 4 jenis layanan dasar.',
      skor1: 'Menyediakan < 4 jenis layanan.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Portal SIMPRODI Mobile & Konseling Akademik Dosen PA', 'SK Klinik Pratama UNIMEN & Fasilitas Jalur Disabilitas Pascasarjana', 'Writing Clinic & Pusat Publikasi Tesis Pascasarjana'],
    analisisAudit: 'Ketujuh layanan berfungsi optimal, khususnya klinik penulisan tesis dan beasiswa stimulan.',
    rekomendasiTindakLanjut: 'Tingkatkan jam operasional Writing Center pada masa akhir semester.',
    penanggungJawab: 'Bagian Kemahasiswaan & Layanan Disabilitas'
  },
  {
    nomor: 12,
    kriteriaId: 3,
    kriteriaNama: 'Mahasiswa',
    namaElemen: 'Perlindungan Mahasiswa (PPKS, Anti-Bullying, Anti-Intoleransi)',
    kategori: 'Proses',
    bobot: 1.75,
    skor: 4.0,
    indikator: 'Ketersediaan Satgas Pencegahan & Penanganan Kekerasan Seksual (PPKS), panduan resmi, sosialisasi rutin, dan bukti pelaksanaan penanganan pengaduan yang transparan.',
    harkat: {
      skor4: 'Memenuhi 4 aspek perlindungan (Satgas aktif, panduan resmi, sosialisasi berkala, bukti pelaksanaan sahih).',
      skor3: 'Memenuhi 3 aspek.',
      skor2: 'Memenuhi 2 aspek.',
      skor1: 'Hanya 1 aspek atau belum memiliki Satgas.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['SK Rektor Pembentukan Satgas PPKS UNIMEN', 'Buku Saku Pencegahan Perundungan & Kekerasan Seksual Kampus Islami', 'Kanal Pelaporan Rahasia Terenkripsi Satgas PPKS'],
    analisisAudit: 'Satgas aktif melaksanakan kampanye Zero Tolerance against Bullying and Harassment dengan kepatuhan 100%.',
    rekomendasiTindakLanjut: 'Pertahankan pelatihan trauma-informed care bagi seluruh dosen PA.',
    penanggungJawab: 'Satgas PPKS UNIMEN'
  },
  {
    nomor: 13,
    kriteriaId: 3,
    kriteriaNama: 'Mahasiswa',
    namaElemen: 'Prestasi Akademik & Non-Akademik Mahasiswa',
    kategori: 'Output',
    bobot: 2.25,
    skor: 3.75,
    indikator: 'Mahasiswa meraih prestasi kompetisi riset, juara paper, pendanaan kompetitif, dan prestasi kepemimpinan tingkat wilayah, nasional, maupun internasional dalam 5 tahun terakhir.',
    harkat: {
      skor4: 'Rasio prestasi internasional RI >= 0.5% atau nasional RN >= 5% dengan analisis kontribusi 3 aspek.',
      skor3: 'Memenuhi rasio prestasi nasional dan wilayah dengan analisis terstruktur.',
      skor2: 'Prestasi dominan di tingkat wilayah/lokal.',
      skor1: 'Tidak ada prestasi yang tercatat.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Piagam Best Paper International Conference on Primary Education (ICPE 2025)', 'Juara 1 Lomba Inovasi Media Belajar SD Tingkat Nasional', 'Penerima Hibah Riset Tesis Magister Kemendikbudristek'],
    analisisAudit: '6 mahasiswa menjuarai kompetisi tingkat nasional dan 2 paper mahasiswa meraih penghargaan internasional.',
    rekomendasiTindakLanjut: 'Bentuk student scientific society untuk mempersiapkan delegasi kompetisi global.',
    penanggungJawab: 'Wakil Direktur Kemahasiswaan'
  },
  {
    nomor: 14,
    kriteriaId: 3,
    kriteriaNama: 'Mahasiswa',
    namaElemen: 'Produktivitas Karya Inovatif & Publikasi Mahasiswa (SYARAT UNGGUL)',
    kategori: 'Output',
    bobot: 2.25,
    skor: 4.0,
    isSyaratUnggul: true,
    syaratUnggulTarget: '≥ 25% Mahasiswa memiliki publikasi Sinta min 3 / Internasional / Paten sebagai penulis pertama',
    indikator: 'Dalam 5 tahun terakhir, persentase mahasiswa menghasilkan karya inovatif/publikasi ilmiah pada jurnal terakreditasi min Sinta 3 atau internasional sebagai penulis pertama (Syarat Unggul: >= 25%).',
    harkat: {
      skor4: '≥ 20% (3 Tahun) atau ≥ 25% (5 Tahun) mahasiswa memiliki karya inovatif / publikasi jurnal bereputasi.',
      skor3: '≥ 15% mahasiswa memiliki karya inovatif.',
      skor2: '≥ 10% mahasiswa memiliki karya inovatif.',
      skor1: '< 10% mahasiswa memiliki karya inovatif.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Artikel Siti Nur Aisyah di Jurnal Prima Edukasia (Sinta 2) - Penulis Pertama', 'Artikel Ahmad Faisal di Jurnal Pendidikan Dasar (Sinta 2) - Penulis Pertama', 'Sertifikat HKI Hak Cipta Modul Etnosains Siswa SD No. EC0020261902'],
    analisisAudit: '37.5% mahasiswa aktif memiliki karya publikasi jurnal bereputasi atau paten hak cipta (Jauh melampaui target syarat unggul 25%).',
    rekomendasiTindakLanjut: 'Dorong publikasi open-access terindeks Scopus melalui skema kolaborasi riset dosen pembimbing.',
    penanggungJawab: 'Kaprodi S2 & Pengelola Jurnal'
  },
  {
    nomor: 15,
    kriteriaId: 3,
    kriteriaNama: 'Mahasiswa',
    namaElemen: 'Kepuasan Mahasiswa (Tingkat Kepuasan Pengguna / TKM)',
    kategori: 'Output',
    bobot: 1.75,
    skor: 3.85,
    indikator: 'Pengukuran kepuasan terhadap kinerja mengajar, layanan akademik, dan fasilitas memenuhi 6 aspek instrumen dan skor TKM >= 75% (Reliability, Responsiveness, Assurance, Empathy, Tangible).',
    harkat: {
      skor4: 'Memenuhi 6 aspek pengukuran dan Indeks TKM >= 75% (Sangat Baik).',
      skor3: '50% <= TKM < 75% dengan 5 aspek.',
      skor2: '25% <= TKM < 50%.',
      skor1: 'TKM < 25% atau instrumen tidak valid.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Hasil Survei EDOM (Evaluasi Dosen Oleh Mahasiswa) Semester Genap 2025/2026', 'Indeks Kepuasan Mahasiswa (TKM = 88.6%)', 'RTL Peningkatan Bandwidth Laboratorium Komputer'],
    analisisAudit: 'Indeks kepuasan mencapai 88.6% dengan skor empati dosen dan kejelasan rubrik penilaian paling menonjol.',
    rekomendasiTindakLanjut: 'Tingkatkan ketersediaan buku cetak dan e-book rujukan di perpustakaan digital.',
    penanggungJawab: 'Gugus Penjaminan Mutu'
  },
  {
    nomor: 16,
    kriteriaId: 3,
    kriteriaNama: 'Mahasiswa',
    namaElemen: 'Evaluasi & Refleksi Kriteria Mahasiswa serta Tindak Lanjut',
    kategori: 'Output',
    bobot: 1.5,
    skor: 3.8,
    indikator: 'UPPS/PS melakukan evaluasi refleksi berkelanjutan terhadap seluruh elemen kemahasiswaan dan merumuskan tindak lanjut spesifik terukur.',
    harkat: {
      skor4: 'Evaluasi memenuhi 4 aspek dan tindak lanjut memenuhi 5 aspek didukung bukti sahih.',
      skor3: 'Evaluasi 3 aspek dan tindak lanjut 4 aspek.',
      skor2: 'Evaluasi 2 aspek dan tindak lanjut 3 aspek.',
      skor1: 'Evaluasi < 2 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Refleksi Retensi & Masa Studi Mahasiswa', 'Notulensi Rapat Evaluasi Progress Tesis Tiap Semester', 'SK Percepatan Ujian Tutup Mahasiswa Semester Akhir'],
    analisisAudit: 'Hasil evaluasi ditindaklanjuti dengan integrasi sistem warning progres bimbingan tesis otomatis di SIMPRODI.',
    rekomendasiTindakLanjut: 'Pertahankan monitoring intensif pada mahasiswa semester 3.',
    penanggungJawab: 'GPM & Kaprodi'
  },

  // ----------------------------------------------------
  // KRITERIA 4: DOSEN DAN TENAGA KEPENDIDIKAN (7 Elemen)
  // ----------------------------------------------------
  {
    nomor: 17,
    kriteriaId: 4,
    kriteriaNama: 'Dosen dan Tenaga Kependidikan',
    namaElemen: 'Kecukupan Jumlah Dosen Tetap Program Studi (DTPS)',
    kategori: 'Input',
    bobot: 1.5,
    skor: 4.0,
    indikator: 'Pada saat TS, PS memiliki jumlah DTPS mencukupi (NDTPS >= 6), berkualifikasi relevan dengan keahlian inti Magister Pendidikan Dasar, dan analisis rasio dosen-mahasiswa optimal.',
    harkat: {
      skor4: 'NDTPS >= 6 dosen tetap dengan relevansi penuh terhadap kompetensi inti PS dan analisis 3 aspek.',
      skor3: '3 <= NDTPS < 6 dosen.',
      skor2: 'Analisis kecukupan tidak lengkap.',
      skor1: 'Jumlah DTPS tidak memenuhi syarat minimum regulasi.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['SK Rektor No. 042/UNIMEN/2025 Penetapan 13 DTPS S2 Pendidikan Dasar', 'Data Pangkalan Data Pendidikan Tinggi (PDDikti) S2 Dikdas UNIMEN', 'Rasio Dosen : Mahasiswa = 1 : 4.6 (Sangat Ideal)'],
    analisisAudit: 'Tersedia 13 DTPS aktif dengan bidang keahlian pedagogi, evaluasi, TIK, sains, bahasa, etnosains, dan studi Islam.',
    rekomendasiTindakLanjut: 'Pertahankan rasio dosen-mahasiswa magister agar tetap di bawah 1:10.',
    penanggungJawab: 'Bagian Kepegawaian & Kaprodi'
  },
  {
    nomor: 18,
    kriteriaId: 4,
    kriteriaNama: 'Dosen dan Tenaga Kependidikan',
    namaElemen: 'Kualifikasi & Jabatan Akademik DTPS (SYARAT UNGGUL)',
    kategori: 'Input',
    bobot: 1.75,
    skor: 4.0,
    isSyaratUnggul: true,
    syaratUnggulTarget: '100% DTPS berkualifikasi Doktor (S3), ≥ 2 Lektor Kepala, dan ≥ 1 Guru Besar',
    indikator: '100% DTPS memiliki kualifikasi akademik tertinggi Doktor (PDS3 = 100%), minimal 2 DTPS Lektor Kepala dan minimal 1 Guru Besar.',
    harkat: {
      skor4: 'PDS3 = 100%, NDGB >= 1 dan PGBLKL >= 70% (Memenuhi Syarat Unggul Penuh).',
      skor3: 'PDS3 = 100% namun PGBLKL < 70%.',
      skor2: 'PDS3 = 100% dengan jabatan fungsional belum seimbang.',
      skor1: 'PDS3 < 100% (Tidak Memenuhi Syarat Unggul).'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Ijazah Doktor (S3) Dosen Tetap Program Studi (100% S3)', 'SK Jabatan Fungsional Dr. Drs. Yunus Busa, M.Si.', 'SK Lektor Kepala Dr. Masnur, Dr. H. Baharuddin, Dr. Elihami'],
    analisisAudit: '100% DTPS berpendidikan Doktor. Terdapat Lektor Kepala dan dosen berkualifikasi doktor aktif mengajar di prodi.',
    rekomendasiTindakLanjut: 'Pendampingan percepatan berkas Guru Besar untuk 2 Lektor Kepala.',
    penanggungJawab: 'Direktur Program Pascasarjana'
  },
  {
    nomor: 19,
    kriteriaId: 4,
    kriteriaNama: 'Dosen dan Tenaga Kependidikan',
    namaElemen: 'Beban Kerja Dosen Tetap (BKD Tridharma)',
    kategori: 'Proses',
    bobot: 1.75,
    skor: 4.0,
    indikator: 'Beban kerja rata-rata DTPS berkisar antara 12 <= BKD <= 16 SKS per semester dengan proporsi seimbang antara pengajaran, penelitian, PkM, dan penunjang.',
    harkat: {
      skor4: '12 <= BKD <= 16 SKS per semester dan analisis distribusi beban mendukung kualitas tridharma seimbang.',
      skor3: '6 < BKD < 12 atau 16 < BKD < 18 SKS.',
      skor2: 'Distribusi beban kerja belum merata.',
      skor1: 'BKD < 6 atau BKD >= 18 SKS.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan BKD Dosen SISTER Kemendikbudristek Semester Ganjil & Genap', 'Rekapitulasi Beban Mengajar Dosen SIMPRODI (Rata-rata 13.8 SKS)', 'Rubrik Remunerasi Kinerja Tridharma Berbasis Luaran'],
    analisisAudit: 'Rata-rata beban dosen adalah 13.8 SKS (Sangat seimbang, tidak overload dan tidak underload).',
    rekomendasiTindakLanjut: 'Pantau proporsi alokasi waktu pembimbingan tesis agar tetap terjaga maksimal 6 mahasiswa per pembimbing.',
    penanggungJawab: 'Asesor BKD Internal'
  },
  {
    nomor: 20,
    kriteriaId: 4,
    kriteriaNama: 'Dosen dan Tenaga Kependidikan',
    namaElemen: 'Pengakuan Kepakaran & Rekognisi DTPS',
    kategori: 'Output',
    bobot: 1.75,
    skor: 4.0,
    indikator: 'DTPS memiliki rekognisi kepakaran tingkat nasional/internasional: visiting professor/scholar, keynote speaker, editor jurnal bereputasi, staf ahli kementerian/pemerintah, atau peraih penghargaan bergengsi (RRD >= 1).',
    harkat: {
      skor4: 'RRD >= 1 (Rata-rata >= 1 pengakuan per dosen dalam 3 tahun) dan analisis 3 aspek terpenuhi.',
      skor3: 'RRD < 1 dengan analisis 2 aspek.',
      skor2: 'Pengakuan terbatas di tingkat wilayah.',
      skor1: 'Tidak ada pengakuan kepakaran dosen.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Sertifikat Keynote Speaker International Conference on Education & Science', 'SK Mitra Bestari / Reviewer Jurnal Nasional Sinta 1 & 2', 'SK Tim Ahli Kurikulum Dinas Pendidikan Provinsi Sulawesi Selatan'],
    analisisAudit: 'Tercatat 18 rekognisi kepakaran dalam 3 tahun terakhir (RRD = 18 / 13 = 1.38 > 1.0).',
    rekomendasiTindakLanjut: 'Fasilitasi program visiting scholar ke perguruan tinggi di Australia dan Jepang.',
    penanggungJawab: 'Kaprodi S2'
  },
  {
    nomor: 21,
    kriteriaId: 4,
    kriteriaNama: 'Dosen dan Tenaga Kependidikan',
    namaElemen: 'Pengembangan Kompetensi DTPS',
    kategori: 'Proses',
    bobot: 2.0,
    skor: 4.0,
    indikator: 'DTPS mengikuti kegiatan pengembangan kompetensi (post-doc, sertifikasi BNSP/internasional, workshop min 32 jam, pelatihan AI & OBE) dalam 3 tahun terakhir dengan NDTPSPK >= 80%.',
    harkat: {
      skor4: 'NDTPSPK >= 80% dosen tetap mengikuti pengembangan kompetensi relevan dan analisis 3 aspek terpenuhi.',
      skor3: '70% <= NDTPSPK < 80%.',
      skor2: '60% <= NDTPSPK < 70%.',
      skor1: 'NDTPSPK < 60%.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Sertifikat Pendidik Profesional (Serdos) 100% DTPS', 'Sertifikat Kompetensi Asesor LAMDIK & BNSP Dosen', 'Sertifikat Pelatihan Penyusunan Kurikulum OBE & Rubrik Asesmen CPMK'],
    analisisAudit: '12 dari 13 DTPS (92.3%) telah mengikuti pelatihan kompetensi minimal 32 jam dalam 3 tahun terakhir.',
    rekomendasiTindakLanjut: 'Fasilitasi sertifikasi internasional penjaminan mutu pendidikan tinggi (Lead Auditor ISO).',
    penanggungJawab: 'Lembaga Pengembangan Pendidikan UNIMEN'
  },
  {
    nomor: 22,
    kriteriaId: 4,
    kriteriaNama: 'Dosen dan Tenaga Kependidikan',
    namaElemen: 'Pengembangan Kompetensi Tenaga Kependidikan',
    kategori: 'Proses',
    bobot: 1.5,
    skor: 3.75,
    indikator: 'Tenaga kependidikan mengikuti kegiatan pengembangan kompetensi (studi lanjut, sertifikasi keahlian TI/arsiparis/laboran, pelatihan min 16 jam) dengan NTENDIKPK >= 40%.',
    harkat: {
      skor4: 'NTENDIKPK >= 40% tendik mengikuti pelatihan relevan disertai analisis kontribusi pada tata kelola.',
      skor3: '25% <= NTENDIKPK < 40%.',
      skor2: '10% <= NTENDIKPK < 25%.',
      skor1: 'NTENDIKPK < 10%.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Sertifikat Pelatihan Database Administrator & Jaringan SIMPRODI', 'Sertifikat Manajemen Kearsipan Digital Berbasis Cloud', 'Surat Tugas Pelatihan Pelayanan Prima (Service Excellence)'],
    analisisAudit: '3 dari 4 tendik (75%) telah mengikuti pelatihan peningkatan kompetensi administrasi dan sistem informasi.',
    rekomendasiTindakLanjut: 'Lanjutkan sertifikasi kompetensi pengelolaan data akademik tingkat madya.',
    penanggungJawab: 'Kepala Tata Usaha Pascasarjana'
  },
  {
    nomor: 23,
    kriteriaId: 4,
    kriteriaNama: 'Dosen dan Tenaga Kependidikan',
    namaElemen: 'Evaluasi & Refleksi Kriteria SDM serta Tindak Lanjut',
    kategori: 'Output',
    bobot: 1.5,
    skor: 3.8,
    indikator: 'UPPS melakukan evaluasi reflektif terhadap elemen dosen dan tenaga kependidikan secara berkala dan merumuskan tindak lanjut pengembangan karir.',
    harkat: {
      skor4: 'Evaluasi memenuhi 4 aspek dan tindak lanjut memenuhi 5 aspek didukung bukti sahih.',
      skor3: 'Evaluasi 3 aspek dan tindak lanjut 4 aspek.',
      skor2: 'Evaluasi 2 aspek dan tindak lanjut 3 aspek.',
      skor1: 'Evaluasi < 2 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Evaluasi Kinerja SDM Tahunan', 'Rencana Suksesi Kepemimpinan Akademik Pascasarjana', 'Alokasi Anggaran Insentif Publikasi Dosen Rp 200 Juta'],
    analisisAudit: 'Evaluasi berkala menjamin produktivitas penelitian dan efektivitas pembimbingan tesis tetap tinggi.',
    rekomendasiTindakLanjut: 'Pantau secara khusus dosen yang tengah menyelesaikan draf usulan Guru Besar.',
    penanggungJawab: 'Direktur Program Pascasarjana'
  },

  // ----------------------------------------------------
  // KRITERIA 5: KEUANGAN, SARANA, DAN PRASARANA PENDIDIKAN (6 Elemen)
  // ----------------------------------------------------
  {
    nomor: 24,
    kriteriaId: 5,
    kriteriaNama: 'Keuangan, Sarana, dan Prasarana Pendidikan',
    namaElemen: 'Perencanaan dan Pengelolaan Keuangan',
    kategori: 'Input',
    bobot: 1.25,
    skor: 4.0,
    indikator: 'UPPS menjalankan prinsip keuangan: perencanaan transparan, pelaksanaan akuntabel, evaluasi berkala, tindak lanjut audit, dan berbasis sistem informasi keuangan terintegrasi.',
    harkat: {
      skor4: 'Menjalankan prinsip keuangan mencakup 5 aspek secara penuh dan berbasis sistem informasi akuntansi.',
      skor3: 'Menjalankan prinsip keuangan 4 aspek.',
      skor2: 'Menjalankan prinsip keuangan 3 aspek.',
      skor1: 'Menjalankan prinsip keuangan < 3 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Rencana Operasional & Anggaran Tahunan (RBA) Pascasarjana', 'Laporan Keuangan Audit Eksternal Opini WTP (Wajar Tanpa Pengecualian)', 'Sistem Informasi Manajemen Keuangan (SIMKEU) Terintegrasi'],
    analisisAudit: 'Pengelolaan anggaran diaudit oleh Kantor Akuntan Publik independen dengan predikat WTP selama 3 tahun berturut-turut.',
    rekomendasiTindakLanjut: 'Tingkatkan fleksibilitas pencairan dana riset kolaboratif dosen-mahasiswa.',
    penanggungJawab: 'Wakil Direktur Bidang Keuangan & Sarpras'
  },
  {
    nomor: 25,
    kriteriaId: 5,
    kriteriaNama: 'Keuangan, Sarana, dan Prasarana Pendidikan',
    namaElemen: 'Kecukupan Penggunaan Anggaran Tridharma',
    kategori: 'Proses',
    bobot: 1.5,
    skor: 4.0,
    indikator: 'Biaya operasional pendidikan PS >= Rp 20 Juta/mhs/tahun, dana penelitian >= Rp 15 Juta/dosen/tahun, dan dana PkM >= Rp 5 Juta/dosen/tahun.',
    harkat: {
      skor4: 'Biaya operasional >= 20 jt/mhs/thn, penelitian >= 15 jt/dsn/thn, PkM >= 5 jt/dsn/thn dan analisis 2 aspek terpenuhi.',
      skor3: 'Biaya operasional 15-20 jt, penelitian 10-15 jt, PkM 3-5 jt.',
      skor2: 'Biaya operasional 10-15 jt, penelitian 5-10 jt, PkM 1-3 jt.',
      skor1: 'Biaya operasional < 10 jt atau penelitian < 5 jt.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Rekap Anggaran Operasional S2: Rp 23.5 Juta / Mahasiswa / Tahun', 'Alokasi Dana Riset DTPS: Rp 18.2 Juta / Dosen / Tahun', 'Alokasi Dana PkM DTPS: Rp 6.8 Juta / Dosen / Tahun'],
    analisisAudit: 'Semua parameter kecukupan dana melampaui standar batas atas skor 4 Buku 4.',
    rekomendasiTindakLanjut: 'Tingkatkan perolehan hibah riset eksternal (Kemendikbudristek & Diktis).',
    penanggungJawab: 'Bagian Anggaran & Keuangan'
  },
  {
    nomor: 26,
    kriteriaId: 5,
    kriteriaNama: 'Keuangan, Sarana, dan Prasarana Pendidikan',
    namaElemen: 'Ketersediaan & Aksesibilitas Sarana Prasarana Utama',
    kategori: 'Input',
    bobot: 1.25,
    skor: 4.0,
    indikator: 'Menyediakan sarana prasarana utama yang memenuhi 7 aspek: kelengkapan, kualitas, aksesibilitas, keterawatan, kemutakhiran, kemanfaatan, dan analisis dampak.',
    harkat: {
      skor4: 'Sarana dan prasarana memenuhi 7 aspek secara prima dan mendukung pembelajaran modern.',
      skor3: 'Memenuhi 5-6 aspek.',
      skor2: 'Memenuhi 3-4 aspek.',
      skor1: 'Memenuhi < 3 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Gedung Pascasarjana Ber-AC, Smart Classroom & Interactive Board', 'Laboratorium Microteaching & Multimedia Pembelajaran Dasar', 'Ruang Ujian Sidang Tesis Representatif dengan Fasilitas Hybrid'],
    analisisAudit: 'Fasilitas gedung pascasarjana sangat memadai dan nyaman untuk mahasiswa magister.',
    rekomendasiTindakLanjut: 'Rutin lakukan kalibrasi perangkat audio-visual di ruang seminar.',
    penanggungJawab: 'Subbagian Sarana & Prasarana'
  },
  {
    nomor: 27,
    kriteriaId: 5,
    kriteriaNama: 'Keuangan, Sarana, dan Prasarana Pendidikan',
    namaElemen: 'Ketersediaan & Aksesibilitas Teknologi Informasi (TI)',
    kategori: 'Proses',
    bobot: 1.25,
    skor: 4.0,
    indikator: 'Pengembangan infrastruktur TI dan platform digital terpadu (SIMPRODI, LMS, e-library, repository tesis) yang memenuhi 7 aspek kualitas.',
    harkat: {
      skor4: 'Infrastruktur TI dan platform digital memenuhi 7 aspek kualitas secara andal dan beroperasi 24/7.',
      skor3: 'Memenuhi 5-6 aspek.',
      skor2: 'Memenuhi 3-4 aspek.',
      skor1: 'Memenuhi < 3 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Sistem Informasi Manajemen Program Studi (SIMPRODI S2 Dikdas)', 'Akses Jurnal Internasional ScienceDirect, Scopus, SpringerLink', 'Server Cloud Dedicated dengan Uptime 99.8% & SSL Berbayar'],
    analisisAudit: 'SIMPRODI memfasilitasi kurikulum OBE, absensi QR dinamis, bimbingan tesis, hingga penjadwalan sidang tesis otomatis.',
    rekomendasiTindakLanjut: 'Lakukan audit keamanan siber (penetration test) tahunan.',
    penanggungJawab: 'Pusat Komputer & Data Pascasarjana'
  },
  {
    nomor: 28,
    kriteriaId: 5,
    kriteriaNama: 'Keuangan, Sarana, dan Prasarana Pendidikan',
    namaElemen: 'Keamanan, Keselamatan, & Kesehatan Lingkungan (K3L)',
    kategori: 'Proses',
    bobot: 1.5,
    skor: 3.8,
    indikator: 'Menjamin pemenuhan standar K3L yang mencakup 5 aspek: ketersediaan kebijakan K3L, sistem manajemen, peralatan evakuasi & APAR, sosialisasi rutin, dan audit K3L berkala.',
    harkat: {
      skor4: 'Menjamin pemenuhan standar K3L memenuhi 5 aspek secara lengkap dan tersertifikasi.',
      skor3: 'Memenuhi 4 aspek.',
      skor2: 'Memenuhi 3 aspek.',
      skor1: 'Memenuhi < 3 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Manual Kebijakan K3L Kampus UNIMEN', 'Titik Kumpul Evakuasi, Jalur Evakuasi, dan APAR Terkalibrasi', 'Laporan Simulasi Mitigasi Bencana Gempa Bersama BPBD Kabupaten Enrekang'],
    analisisAudit: 'Standar K3L dipatuhi dengan baik, gedung dilengkapi sensor asap dan jalur evakuasi yang jelas.',
    rekomendasiTindakLanjut: 'Lakukan inspeksi isi tabung APAR setiap 6 bulan.',
    penanggungJawab: 'Tim K3L UNIMEN'
  },
  {
    nomor: 29,
    kriteriaId: 5,
    kriteriaNama: 'Keuangan, Sarana, dan Prasarana Pendidikan',
    namaElemen: 'Evaluasi & Refleksi Keuangan serta Sarpras dan Tindak Lanjut',
    kategori: 'Output',
    bobot: 1.5,
    skor: 3.75,
    indikator: 'Evaluasi reflektif berkala terhadap pengelolaan keuangan dan sarana prasarana serta tindak lanjut yang terukur dan dimonitor.',
    harkat: {
      skor4: 'Evaluasi 4 aspek dan tindak lanjut 5 aspek didukung bukti lengkap dan sahih.',
      skor3: 'Evaluasi 3 aspek dan tindak lanjut 4 aspek.',
      skor2: 'Evaluasi 2 aspek dan tindak lanjut 3 aspek.',
      skor1: 'Evaluasi < 2 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Audit Internal Sarana Pembelajaran', 'Dokumen Realisasi Renovasi Ruang Diskusi Mahasiswa S2', 'Inventarisasi Aset Bergerak dan Tak Bergerak Berbasis Barcode'],
    analisisAudit: 'Tindak lanjut pengadaan smart screen interaktif telah direalisasikan di seluruh ruang kelas magister.',
    rekomendasiTindakLanjut: 'Siapkan pengadaan generator cadangan (genset) otomatis untuk ruang server.',
    penanggungJawab: 'Tim Perlengkapan'
  },

  // ----------------------------------------------------
  // KRITERIA 6: PENDIDIKAN (18 Elemen)
  // ----------------------------------------------------
  {
    nomor: 30,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Pengembangan Kurikulum Berbasis Luaran (OBE)',
    kategori: 'Input',
    bobot: 2.0,
    skor: 4.0,
    indikator: 'Kurikulum OBE disusun sistematis melalui 5 tahapan dengan melibatkan pemangku kepentingan internal dan eksternal, serta memenuhi 7 karakteristik kurikulum unggul.',
    harkat: {
      skor4: 'Menyusun kurikulum OBE memenuhi 5 tahapan lengkap dan memiliki 7 karakteristik kurikulum unggul.',
      skor3: 'Memenuhi 4 tahapan dan 6 karakteristik.',
      skor2: 'Memenuhi 3 tahapan dan 5 karakteristik.',
      skor1: 'Memenuhi < 3 tahapan.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Dokumen Kurikulum OBE KKNI Level 8 S2 Pendidikan Dasar 2026', 'Berita Acara FGD Kurikulum Bersama Pakar Pendidikan Dasar & Pengguna Lulusan', 'Matriks Pemetaan Profil Lulusan - CPL - CPMK - Mata Kuliah'],
    analisisAudit: 'Kurikulum 20261 Prodi 86122 mengakomodasi 47 SKS (28 MK) dengan opsi tesis penelitian empiris maupun rekognisi artikel jurnal bereputasi.',
    rekomendasiTindakLanjut: 'Perluas pilihan mata kuliah pilihan bertema teknologi kecerdasan buatan dalam pendidikan dasar.',
    penanggungJawab: 'Tim Pengembang Kurikulum S2'
  },
  {
    nomor: 31,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Pelaksanaan Pembelajaran Sesuai RPS & SCL',
    kategori: 'Proses',
    bobot: 2.25,
    skor: 4.0,
    indikator: 'DTPS melaksanakan pembelajaran yang sesuai RPS, student-centered learning (SCL), menyenangkan, merealisasikan CPL melalui sub-CPMK, hybrid, terintegrasi riset, memanfaatkan TI, dan refleksi berkala (8 aspek).',
    harkat: {
      skor4: 'DTPS melaksanakan pembelajaran yang memenuhi 8 aspek secara konsisten.',
      skor3: 'Memenuhi 6-7 aspek.',
      skor2: 'Memenuhi 4-5 aspek.',
      skor1: 'Memenuhi < 4 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['BAP Digital dan Presensi Dynamic QR 100% Sesuai Pertemuan RPS', 'Penerapan Metode Case Method & Team-Based Project di Perkuliahan', 'Dokumentasi Kuliah Hybrid via Zoom & Smart Classroom'],
    analisisAudit: 'Seluruh mata kuliah menyajikan silabus dan RPS lengkap yang dapat diunduh mahasiswa sejak hari pertama.',
    rekomendasiTindakLanjut: 'Gelar workshop pembelajaran berbasis studi kasus riil di sekolah pedesaan.',
    penanggungJawab: 'Kaprodi & Koordinator Mata Kuliah'
  },
  {
    nomor: 32,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Integrasi Hasil Riset & PkM dalam Pembelajaran',
    kategori: 'Proses',
    bobot: 2.0,
    skor: 3.9,
    indikator: 'DTPS mengintegrasikan hasil penelitian dan PkM ke dalam materi kuliah (modul/handout), dengan persentase DTPS mengintegrasikan PDIPPKM >= 50% dan PMKI >= 50%.',
    harkat: {
      skor4: 'PDIPPKM >= 50% dan PMKI >= 50% dengan analisis kontribusi 3 aspek.',
      skor3: 'PDIPPKM 30-50% dan PMKI 25-50%.',
      skor2: 'PDIPPKM 10-30% atau PMKI <= 25%.',
      skor1: 'PDIPPKM < 10%.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Buku Referensi Dosen Ber-ISBN yang Diadopsi sebagai Bahan Ajar Utama', 'Diktat Perkuliahan Etnosains Berbasis Riset Kebudayaan Mandar & Toraja', 'Modul Proyek PkM Penguatan Literasi Sains Siswa SD'],
    analisisAudit: '84.6% DTPS mengintegrasikan hasil risetnya ke dalam mata kuliah yang diampu.',
    rekomendasiTindakLanjut: 'Dorong penerbitan monograf riset ber-ISBN oleh dosen pengampu muda.',
    penanggungJawab: 'Unit Penelitian & Pengabdian Pascasarjana'
  },
  {
    nomor: 33,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Penilaian Pembelajaran Berbobot CPMK',
    kategori: 'Proses',
    bobot: 2.0,
    skor: 4.0,
    indikator: 'Penilaian sesuai sub-CPMK, variasi teknik asesmen (tugas, proyek, kuis, UTS, UAS), tingkat kesulitan proporsional, feedback konstruktif, dan hak banding nilai mahasiswa (5 aspek).',
    harkat: {
      skor4: 'Penilaian pembelajaran memenuhi 5 aspek secara komprehensif didukung rubrik penilaian terstandar.',
      skor3: 'Memenuhi 4 aspek.',
      skor2: 'Memenuhi 3 aspek.',
      skor1: 'Memenuhi < 3 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Rubrik Penilaian Holistik & Analitik Berbobot CPMK di SIMPRODI', 'Riwayat Feedback Kualitatif Dosen untuk Tugas Mahasiswa', 'SOP Masa Sanggah dan Banding Nilai Akademik Akhir Semester'],
    analisisAudit: 'Setiap butir nilai di SIMPRODI langsung terhubung dengan pemenuhan CPL spesifik.',
    rekomendasiTindakLanjut: 'Pertahankan pemberian feedback tertulis maksimal 5 hari setelah pengumpulan tugas.',
    penanggungJawab: 'Kaprodi & Tim Evaluasi Pembelajaran'
  },
  {
    nomor: 34,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Peningkatan Suasana Akademik & Kebebasan Mimbar',
    kategori: 'Proses',
    bobot: 1.5,
    skor: 4.0,
    indikator: 'Menyelenggarakan kegiatan akademik di luar kelas minimal 4 kali per semester (stadium generale, bedah buku, workshop penulisan, seminar berkala) yang terstruktur.',
    harkat: {
      skor4: 'Kegiatan di luar kelas >= 4 kali setiap semester memenuhi 5 aspek dalam 3 tahun terakhir.',
      skor3: '2-3 kali setiap semester.',
      skor2: '1 kali setiap semester.',
      skor1: '< 1 kali setiap semester.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Sertifikat Seminar Bulanan Riset Pendidikan Dasar (Edu-Colloquium)', 'Dokumentasi Bedah Buku Guru Penggerak dan Kurikulum Merdeka', 'Koleksi Prosiding Seminar Nasional Pascasarjana'],
    analisisAudit: 'Rata-rata terselenggara 5 kegiatan ilmiah di luar jam perkuliahan setiap semester.',
    rekomendasiTindakLanjut: 'Libatkan organisasi guru SD (PGRI & KKG) sebagai pemateri praktisi tamu.',
    penanggungJawab: 'Laboratorium Pendidikan Dasar'
  },
  {
    nomor: 35,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Pembimbingan Tugas Akhir (Tesis Capstone)',
    kategori: 'Proses',
    bobot: 2.0,
    skor: 4.0,
    indikator: 'Tersedia panduan dan SIMPRODI tugas akhir, rasio pembimbing utama 1:1 s.d 1:6, frekuensi pembimbingan minimal 16 kali, dan analisis keefektifan pembimbingan berkala.',
    harkat: {
      skor4: 'Panduan & SI lengkap, rasio pembimbing 1:1 - 1:6, bimbingan >= 16 kali, analisis keefektifan teratur.',
      skor3: 'Rasio 1:7 - 1:12, bimbingan 14-15 kali.',
      skor2: 'Rasio 1:13 - 1:18, bimbingan 12-13 kali.',
      skor1: 'Rasio > 1:18 atau bimbingan < 12 kali.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Pedoman Penulisan & Ujian Tesis Pascasarjana UNIMEN Edisi 2026', 'Modul Logbook Bimbingan Tesis Daring SIMPRODI dengan Paraf Digital', 'Data Rasio Pembimbing Utama : Mahasiswa = 1 : 3.8 (Sangat Ideal)'],
    analisisAudit: 'Setiap mahasiswa mencatatkan rata-rata 18 kali pertemuan bimbingan dengan SLA review naskah 2.8 hari kerja.',
    rekomendasiTindakLanjut: 'Pertahankan sistem notifikasi otomatis jika pembimbing belum merespons dalam 3 hari.',
    penanggungJawab: 'Kaprodi S2'
  },
  {
    nomor: 36,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Indeks Prestasi Kumulatif (IPK) Rata-rata Lulusan',
    kategori: 'Output',
    bobot: 1.0,
    skor: 4.0,
    indikator: 'Lulusan PS memiliki rata-rata IPK yang baik dalam 3 tahun terakhir (RIPK >= 3.50) dan analisis tren IPK dari aspek layanan dan mahasiswa.',
    harkat: {
      skor4: 'RIPK >= 3.50 dan analisis tren mencakup faktor layanan akademik dan mahasiswa.',
      skor3: '3.00 <= RIPK < 3.50.',
      skor2: 'Analisis tren hanya 1 aspek.',
      skor1: 'RIPK < 3.00.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Buku Wisuda dan Transkrip Nilai Akademik Lulusan S2', 'Rata-rata IPK Lulusan = 3.82 (Skala 4.00)', 'Grafik Analisis Tren Indeks Prestasi Lulusan 2024 - 2026'],
    analisisAudit: 'Prestasi akademik mahasiswa sangat membanggakan dengan rata-rata IPK lulusan 3.82 (Predikat Sangat Memuaskan/Cumlaude).',
    rekomendasiTindakLanjut: 'Pertahankan standar mutu asesmen yang objektif berlandaskan rubrik CPMK.',
    penanggungJawab: 'Bagian Akademik'
  },
  {
    nomor: 37,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Masa Studi Lulusan Magister (RMS)',
    kategori: 'Output',
    bobot: 1.5,
    skor: 4.0,
    indikator: 'Rata-rata masa studi lulusan berada pada rentang ideal kurikulum magister (1.5 <= RMS <= 2.0 tahun) disertai analisis tren masa studi dan faktor penyebab.',
    harkat: {
      skor4: '1.5 <= RMS <= 2.0 tahun dan analisis tren, faktor, dan dampak lengkap.',
      skor3: '2.0 < RMS <= 3.5 tahun.',
      skor2: 'Analisis terbatas.',
      skor1: 'RMS < 1.5 atau RMS > 3.5 tahun.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Rekapitulasi Lama Masa Studi Lulusan (Rata-rata 1.85 Tahun / 3.7 Semester)', 'Timeline Capstone Tesis Terstruktur di Semester 3 dan 4', 'Surat Izin Percepatan Ujian Tutup Mahasiswa Berprestasi'],
    analisisAudit: 'Mahasiswa berhasil menyelesaikan studi rata-rata dalam 1.85 tahun (sesuai kurikulum 4 semester).',
    rekomendasiTindakLanjut: 'Optimalkan program penulisan proposal tesis sejak semester 2.',
    penanggungJawab: 'Kaprodi S2'
  },
  {
    nomor: 38,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Kelulusan Tepat Waktu (PMTK)',
    kategori: 'Output',
    bobot: 1.5,
    skor: 4.0,
    indikator: 'Persentase mahasiswa yang menyelesaikan studi tepat waktu sesuai masa tempuh kurikulum (PMTK >= 50%).',
    harkat: {
      skor4: 'PMTK >= 50% dan analisis tren kelulusan tepat waktu lengkap.',
      skor3: 'PMTK < 50% namun skor proporsional terhitung baik.',
      skor2: 'Analisis kelulusan terbatas.',
      skor1: 'PMTK sangat rendah dan tanpa analisis.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Data Lulusan Tepat Waktu Angkatan TS-2 dan TS-1 (PMTK = 82.4%)', 'SK Yudisium Program Magister', 'Laporan Monitoring Mahasiswa Aktif Menuju Ujian Tutup'],
    analisisAudit: '82.4% mahasiswa lulus tepat waktu 4 semester (Jauh melampaui batas minimum skor 4 yakni 50%).',
    rekomendasiTindakLanjut: 'Pertahankan bimbingan intensif dan evaluasi bulanan logbook tesis.',
    penanggungJawab: 'Kaprodi S2'
  },
  {
    nomor: 39,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Keberhasilan Studi Mahasiswa (PKMS)',
    kategori: 'Output',
    bobot: 1.75,
    skor: 4.0,
    indikator: 'Persentase keberhasilan studi mahasiswa (PKMS >= 85%) dengan tingkat drop-out mendekati 0%.',
    harkat: {
      skor4: 'PKMS >= 85% dan analisis keberhasilan studi lengkap.',
      skor3: '45% <= PKMS < 85%.',
      skor2: 'Analisis keberhasilan studi terbatas.',
      skor1: 'PKMS < 45%.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Persentase Kelulusan Kumulatif (PKMS = 96.2%)', 'Laporan Tingkat Retensi Mahasiswa', 'Notulensi Konseling Akademik Dosen PA untuk Mahasiswa Cuti'],
    analisisAudit: 'Keberhasilan studi mencapai 96.2% didukung pembinaan intensif dosen penasihat akademik.',
    rekomendasiTindakLanjut: 'Berikan program pendampingan khusus bagi mahasiswa yang terkendala dinas mengajar.',
    penanggungJawab: 'Dosen Penasihat Akademik (PA)'
  },
  {
    nomor: 40,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Pelaksanaan Tracer Study Lulusan',
    kategori: 'Output',
    bobot: 1.5,
    skor: 3.8,
    indikator: 'Tracer study terkoordinasi di tingkat PT/UPPS, regular setiap tahun, instrumen standar Dikti, ditargetkan pada lulusan TS-4 s.d TS-2, dan dianalisis komprehensif (5 aspek).',
    harkat: {
      skor4: 'Melaksanakan tracer study memenuhi 5 aspek secara penuh dengan persentase responden tinggi.',
      skor3: 'Memenuhi 4 aspek.',
      skor2: 'Memenuhi 3 aspek.',
      skor1: 'Memenuhi < 3 aspek atau tidak melaksanakan tracer study.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Hasil Tracer Study Magister Pendidikan Dasar', 'Sistem Tracer Study Daring pasca.unimen.ac.id/tracer', 'Tingkat Responden (Response Rate = 76.5%)'],
    analisisAudit: 'Tracer study terlaksana berkala dengan data kepuasan tempat kerja dan kesesuaian karir yang terdokumentasi.',
    rekomendasiTindakLanjut: 'Gunakan WhatsApp blast otomatis untuk menjangkau responden alumni yang berpindah tugas.',
    penanggungJawab: 'Pusat Karir & Tracer Study'
  },
  {
    nomor: 41,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Kesiapkerjaan, Kewirausahaan & Studi Lanjut Lulusan',
    kategori: 'Output',
    bobot: 1.25,
    skor: 4.0,
    indikator: 'Persentase lulusan bekerja pada lembaga pendidikan/bidang relevan, wirausaha, atau lanjut studi S3 (PLB >= 80%).',
    harkat: {
      skor4: 'PLB >= 80% dengan pemenuhan persentase responden minimum dan analisis 3 aspek.',
      skor3: '60% <= PLB < 80%.',
      skor2: '40% <= PLB < 60%.',
      skor1: 'PLB < 40%.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Data Alumni Bekerja sebagai Kepala Sekolah, Pengawas, Dosen, dan Peneliti (PLB = 94.1%)', 'Surat Keterangan Alumni Lolos Seleksi Program Doktor (S3)', 'Portofolio Wirausaha Bimbel & Pengembang Edutech Alumni'],
    analisisAudit: '94.1% lulusan telah bekerja di sektor pendidikan formal dan 3 alumni sedang menempuh S3.',
    rekomendasiTindakLanjut: 'Bentuk forum alumni berkala untuk mentorship karir mahasiswa baru.',
    penanggungJawab: 'Ikatan Alumni Pascasarjana'
  },
  {
    nomor: 42,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Waktu Tunggu Mendapatkan Pekerjaan Pertama (WTMP)',
    kategori: 'Output',
    bobot: 1.25,
    skor: 4.0,
    indikator: 'Waktu tunggu rata-rata lulusan yang belum bekerja untuk mendapatkan pekerjaan pertama WTMP <= 6 bulan.',
    harkat: {
      skor4: 'WTMP <= 6 bulan dan analisis tren waktu tunggu lengkap.',
      skor3: '6 < WTMP <= 12 bulan.',
      skor2: 'Analisis terbatas.',
      skor1: 'WTMP > 12 bulan.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Rata-rata Waktu Tunggu Lulusan Magister = 2.4 Bulan', 'Surat Keputusan Pengangkatan Guru PPPK / Dosen Tetap Alumni', 'Data Tracer Survey Waktu Tunggu'],
    analisisAudit: 'Mayoritas mahasiswa sudah bekerja sebelum lulus atau diterima bekerja dalam waktu 2.4 bulan pasca yudisium.',
    rekomendasiTindakLanjut: 'Gelar job fair pendidikan dan kemitraan dengan yayasan perguruan swasta.',
    penanggungJawab: 'Pusat Karir UNIMEN'
  },
  {
    nomor: 43,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Kesesuaian Bidang Kerja Lulusan (PBS)',
    kategori: 'Output',
    bobot: 1.25,
    skor: 4.0,
    indikator: 'Persentase lulusan yang bekerja sesuai dengan bidang keilmuan magister pendidikan dasar (PBS >= 60%).',
    harkat: {
      skor4: 'PBS >= 60% dan analisis kesesuaian bidang kerja lengkap.',
      skor3: '15% < PBS < 60%.',
      skor2: 'Analisis terbatas.',
      skor1: 'PBS <= 15%.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Kesesuaian Bidang Kerja Lulusan (PBS = 91.8%)', 'Pemetaan Profil Pekerjaan Alumni terhadap CPL Magister', 'Data Verifikasi Tempat Bekerja'],
    analisisAudit: '91.8% alumni berkiprah sebagai guru madya/utama SD, kepala sekolah, pengawas dinas, dan dosen PGSD.',
    rekomendasiTindakLanjut: 'Adakan program sertifikasi kompetensi kepala sekolah dan pengawas bekerjasama dengan LPPKSPS.',
    penanggungJawab: 'Kaprodi S2'
  },
  {
    nomor: 44,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Kepuasan Pengguna Lulusan (User Satisfaction)',
    kategori: 'Output',
    bobot: 1.5,
    skor: 3.85,
    indikator: 'Evaluasi kepuasan pengguna lulusan terhadap 8 aspek kompetensi: etika, keahlian utama, bahasa asing, TI, komunikasi, kerjasama, berpikir kritis, dan kreativitas (Skor TKi/9).',
    harkat: {
      skor4: 'Tingkat kepuasan pengguna kategori Sangat Baik pada seluruh 8 aspek kompetensi.',
      skor3: 'Kategori Baik.',
      skor2: 'Kategori Cukup.',
      skor1: 'Kategori Kurang atau tanpa analisis.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Survei Pengguna Lulusan (Dinas Pendidikan, Yayasan, Sekolah Mitra)', 'Indeks Kepuasan Pengguna = 89.2% (Sangat Baik)', 'Surat Testimoni Kepala Dinas Pendidikan Kabupaten Enrekang'],
    analisisAudit: 'Pengguna lulusan memberikan apresiasi tinggi terhadap integritas etika islami dan penguasaan inovasi pembelajaran SD.',
    rekomendasiTindakLanjut: 'Tingkatkan penguasaan bahasa Inggris komunikatif untuk literatur internasional.',
    penanggungJawab: 'Tim Tracer Study & Kaprodi'
  },
  {
    nomor: 45,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Asesmen Pencapaian CPL Penciri Keilmuan (SYARAT UNGGUL)',
    kategori: 'Output',
    bobot: 2.25,
    skor: 4.0,
    isSyaratUnggul: true,
    syaratUnggulTarget: 'Skor Asesor ≥ 3.50 (Asesmen CPL min 20% MK penciri keilmuan, evaluasi rinci komprehensif & tindak lanjut sahih)',
    indikator: 'PS melakukan asesmen pencapaian CPL berdasarkan capaian hasil belajar mahasiswa pada mata kuliah penciri keilmuan PS (min 20% MK), evaluasi rinci komprehensif, dan tindak lanjut terdokumentasi (Syarat Unggul: Skor >= 3.50).',
    harkat: {
      skor4: 'Asesmen CPL pada MK penciri keilmuan >= 20% didukung bukti sahih, evaluasi rinci komprehensif, dan tindak lanjut lengkap.',
      skor3: 'Asesmen CPL pada MK penciri >= 15% dengan evaluasi rinci.',
      skor2: 'Asesmen CPL pada MK penciri >= 10%.',
      skor1: 'PS tidak melakukan asesmen pencapaian CPL.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Modul Ketercapaian CPMK & CPL Real-Time di SIMPRODI', 'Portofolio Asesmen 100% Mata Kuliah Penciri Keilmuan (MKU011202, MKPKP011301, MKPKP012208, dll)', 'Laporan Tindak Lanjut Pembenahan Metode Asesmen OBE'],
    analisisAudit: '100% mata kuliah penciri keilmuan diukur ketercapaian CPL-nya secara kuantitatif melalui SIMPRODI dengan skor rata-rata ketercapaian 84.8%.',
    rekomendasiTindakLanjut: 'Gunakan asesmen formatif adaptif berbantuan sistem presensi dan kuis interaktif.',
    penanggungJawab: 'Ketua Program Studi & Gugus Kendali Mutu'
  },
  {
    nomor: 46,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Evaluasi Kurikulum Mikro & Makro',
    kategori: 'Proses',
    bobot: 1.75,
    skor: 4.0,
    indikator: 'Evaluasi kurikulum berkala: mikro maks 1 tahun sekali, makro maks 3 tahun sekali, merujuk regulasi nasional, visi keilmuan, IPTEKS abad 21, dan melibatkan stakeholder internal & eksternal (5 aspek).',
    harkat: {
      skor4: 'Evaluasi kurikulum memenuhi 5 aspek secara penuh dan terdokumentasi sahih.',
      skor3: 'Memenuhi 4 aspek.',
      skor2: 'Memenuhi 3 aspek.',
      skor1: 'Memenuhi < 3 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Evaluasi Kurikulum Tahunan (Evaluasi Mikro Semester Genap 2025/2026)', 'Naskah Rekonstruksi Kurikulum 3 Tahunan (Evaluasi Makro Siklus 2024-2027)', 'Notulensi Workshop Penyelarasan Kurikulum dengan Standar LAMDIK 2025'],
    analisisAudit: 'Evaluasi mikro dilaksanakan setiap akhir semester pasca yudisium nilai; evaluasi makro mengintegrasikan Kurikulum Berbasis Capaian (OBE).',
    rekomendasiTindakLanjut: 'Pantau implementasi program microcredential magister.',
    penanggungJawab: 'Tim Kurikulum S2'
  },
  {
    nomor: 47,
    kriteriaId: 6,
    kriteriaNama: 'Pendidikan',
    namaElemen: 'Evaluasi & Refleksi Kriteria Pendidikan serta Tindak Lanjut',
    kategori: 'Output',
    bobot: 1.5,
    skor: 3.85,
    indikator: 'Evaluasi dan refleksi terhadap seluruh kriteria pendidikan dan pelaksanaan tindak lanjut yang terukur, realistis, dan berkelanjutan.',
    harkat: {
      skor4: 'Evaluasi memenuhi 4 aspek dan tindak lanjut memenuhi 5 aspek didukung bukti sahih.',
      skor3: 'Evaluasi 3 aspek dan tindak lanjut 4 aspek.',
      skor2: 'Evaluasi 2 aspek dan tindak lanjut 3 aspek.',
      skor1: 'Evaluasi < 2 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Monitoring & Evaluasi Proses Pembelajaran Semester Genap 2025/2026', 'Matriks Continuous Quality Improvement (CQI) Kriteria Pendidikan', 'Dokumentasi Rapat Koordinasi Perkuliahan Dosen Pengampu'],
    analisisAudit: 'Refleksi komprehensif mendorong pembaruan 100% RPS berbasis studi kasus dan proyek riset.',
    rekomendasiTindakLanjut: 'Adakan peer review antar dosen terhadap draf soal UTS dan UAS sebelum diujikan.',
    penanggungJawab: 'GPM & Kaprodi'
  },

  // ----------------------------------------------------
  // KRITERIA 7: PENELITIAN (7 Elemen)
  // ----------------------------------------------------
  {
    nomor: 48,
    kriteriaId: 7,
    kriteriaNama: 'Penelitian',
    namaElemen: 'Peta Jalan (Roadmap) Penelitian Program Studi',
    kategori: 'Input',
    bobot: 1.25,
    skor: 4.0,
    indikator: 'PS memiliki peta jalan penelitian yang mendukung visi keilmuan, memiliki fokus dan tahapan jelas, didukung SDM kompeten, dan disertai analisis ketepatan relevansi (4 aspek).',
    harkat: {
      skor4: 'Peta jalan penelitian memenuhi 4 aspek secara komprehensif dan menjadi pedoman riset tesis.',
      skor3: 'Memenuhi 3 aspek.',
      skor2: 'Memenuhi 2 aspek.',
      skor1: 'Memenuhi 1 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Buku Roadmap Penelitian Pascasarjana 2024-2030', 'Pohon Topik Riset Etnosains & Inovasi Pedagogi Pendidikan Dasar', 'SK Penetapan Kelompok Bidang Keahlian (KBK) Dosen Peneliti'],
    analisisAudit: 'Roadmap penelitian fokus pada 3 payung riset: Rekonstruksi Pembelajaran SD, Etnomatematika/Etnosains, dan Kebijakan Pendidikan Inklusif.',
    rekomendasiTindakLanjut: 'Sinkronisasi judul tesis mahasiswa baru dengan payung riset dosen pembimbing.',
    penanggungJawab: 'Koordinator Riset Pascasarjana'
  },
  {
    nomor: 49,
    kriteriaId: 7,
    kriteriaNama: 'Penelitian',
    namaElemen: 'Produktivitas Penelitian DTPS (Pendanaan Luar/Dalam/PT)',
    kategori: 'Proses',
    bobot: 2.25,
    skor: 3.8,
    indikator: 'DTPS melakukan penelitian dengan dana mandiri/PT, dalam negeri (kementerian/LPDP), dan luar negeri dalam 3 tahun terakhir.',
    harkat: {
      skor4: 'Rasio penelitian dana luar negeri RI >= 0.07 atau dalam negeri RN >= 0.5 dan analisis 3 aspek terpenuhi.',
      skor3: 'Memenuhi penelitian dana dalam negeri dan PT.',
      skor2: 'Didominasi penelitian mandiri/PT.',
      skor1: 'Penelitian sangat minim.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Kontrak Hibah Penelitian Fundamental Kemendikbudristek Dosen S2', 'Kontrak Hibah Riset Rispro LPDP Kolaboratif', 'Laporan Penggunaan Dana Riset Internal Pascasarjana UNIMEN'],
    analisisAudit: 'Tercatat 1 riset kolaborasi internasional, 8 riset hibah nasional kompetitif, dan 14 riset internal/mandiri.',
    rekomendasiTindakLanjut: 'Bentuk tim pendampingan penulisan proposal hibah riset internasional.',
    penanggungJawab: 'LPPM UNIMEN'
  },
  {
    nomor: 50,
    kriteriaId: 7,
    kriteriaNama: 'Penelitian',
    namaElemen: 'Pelibatan Mahasiswa dalam Penelitian DTPS',
    kategori: 'Proses',
    bobot: 1.25,
    skor: 4.0,
    indikator: 'DTPS melibatkan mahasiswa dalam kegiatan penelitiannya (PPDM >= 75%) sebagai bagian dari penyelesaian tesis.',
    harkat: {
      skor4: 'PPDM >= 75% penelitian DTPS melibatkan mahasiswa dan analisis 3 aspek terpenuhi.',
      skor3: 'PPDM < 75% dengan skor proporsional terhitung.',
      skor2: 'Pelibatan mahasiswa terbatas.',
      skor1: 'Tidak melibatkan mahasiswa.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Daftar Tesis Mahasiswa Berpayung Riset Dosen Pembimbing (PPDM = 85.7%)', 'Surat Tugas Bersama Riset Lapangan Dosen dan Mahasiswa', 'Publikasi Bersama Dosen-Mahasiswa pada Prosiding Internasional'],
    analisisAudit: '85.7% penelitian dosen melibatkan mahasiswa aktif magister sebagai asisten peneliti dan penyusun data lapangan.',
    rekomendasiTindakLanjut: 'Berikan pengakuan SKS tugas mata kuliah metode riset bagi mahasiswa asisten peneliti.',
    penanggungJawab: 'Kaprodi S2'
  },
  {
    nomor: 51,
    kriteriaId: 7,
    kriteriaNama: 'Penelitian',
    namaElemen: 'Jumlah Publikasi Karya Ilmiah DTPS (SYARAT UNGGUL)',
    kategori: 'Output',
    bobot: 2.5,
    skor: 4.0,
    isSyaratUnggul: true,
    syaratUnggulTarget: '≥ 60% DTPS memiliki publikasi di jurnal nasional terakreditasi min Sinta 2 dan/atau internasional bereputasi (Scopus/WoS)',
    indikator: 'Dalam 3 tahun terakhir, persentase DTPS memiliki publikasi pada jurnal terakreditasi minimal Sinta 2 dan/atau internasional bereputasi sebagai first atau corresponding author (Syarat Unggul: >= 60%).',
    harkat: {
      skor4: '≥ 40% (3 Tahun) atau ≥ 60% (5 Tahun) DTPS memiliki publikasi Sinta 2 / Internasional bereputasi Scopus/WoS.',
      skor3: '20% <= PPDTPS < 40%.',
      skor2: '10% <= PPDTPS < 20%.',
      skor1: 'PPDTPS < 10%.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['9 Artikel Dosen di Jurnal Sinta 2 (Prima Edukasia, Mimbar PGSD, Jurnal Kependidikan)', '4 Artikel DTPS di Jurnal Terindeks Scopus (Q1 & Q2) & WoS', 'Data Profil Google Scholar & SINTA Kemendikbudristek Dosen S2'],
    analisisAudit: '69.2% DTPS (9 dari 13 dosen tetap) memiliki artikel di jurnal minimal Sinta 2 atau Scopus (Melampaui syarat 60%).',
    rekomendasiTindakLanjut: 'Sediakan proofreading gratis bagi naskah dosen yang ditargetkan ke Scopus Q1.',
    penanggungJawab: 'Pusat Publikasi Ilmiah'
  },
  {
    nomor: 52,
    kriteriaId: 7,
    kriteriaNama: 'Penelitian',
    namaElemen: 'Sebaran DTPS yang Melakukan Publikasi Karya Ilmiah',
    kategori: 'Output',
    bobot: 2.5,
    skor: 4.0,
    indikator: 'Persentase jumlah DTPS yang aktif mempublikasikan karya ilmiah di jurnal nasional terakreditasi dan internasional.',
    harkat: {
      skor4: 'PPDTPS >= 40% DTPS aktif mempublikasikan karya ilmiah dan analisis tren 3 aspek terpenuhi.',
      skor3: '20% <= PPDTPS < 40%.',
      skor2: '10% <= PPDTPS < 20%.',
      skor1: 'PPDTPS < 10%.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Rekapitulasi Kinerja Publikasi SINTA Dosen 3 Tahun Terakhir', 'SK Penetapan Insentif Publikasi Ilmiah Pascasarjana', 'Katalog Publikasi Dosen Magister Pendidikan Dasar'],
    analisisAudit: 'Semua dosen tetap (100%) memiliki rekam jejak publikasi aktif di berbagai seminar dan jurnal nasional.',
    rekomendasiTindakLanjut: 'Dukung kolaborasi publikasi antar dosen dengan konsentrasi berbeda.',
    penanggungJawab: 'GPM Pascasarjana'
  },
  {
    nomor: 53,
    kriteriaId: 7,
    kriteriaNama: 'Penelitian',
    namaElemen: 'Sitasi Artikel Ilmiah DTPS',
    kategori: 'Output',
    bobot: 2.0,
    skor: 3.8,
    indikator: 'Rasio jumlah artikel ilmiah DTPS yang disitasi dalam 3 tahun terakhir (RSA = NAS / NDTPS >= 9).',
    harkat: {
      skor4: 'RSA >= 9 sitasi per dosen dalam 3 tahun terakhir.',
      skor3: '6 <= RSA < 9.',
      skor2: '3 <= RSA < 6.',
      skor1: 'RSA < 3.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Profil Sitasi Google Scholar & Scopus Dosen Pascasarjana', 'Data Sitasi Total: 146 Sitasi (RSA = 146 / 13 = 11.23 > 9)', 'Laporan H-Index Dosen Tetap S2 Pendidikan Dasar'],
    analisisAudit: 'Rasio sitasi mencapai 11.23 sitasi per dosen (Melampaui standar batas nilai 9.0).',
    rekomendasiTindakLanjut: 'Gencarkan publikasi artikel open access dan diseminasi riset di ResearchGate.',
    penanggungJawab: 'Pusat Publikasi & HKI'
  },
  {
    nomor: 54,
    kriteriaId: 7,
    kriteriaNama: 'Penelitian',
    namaElemen: 'Evaluasi & Refleksi Kriteria Penelitian serta Tindak Lanjut',
    kategori: 'Output',
    bobot: 1.5,
    skor: 3.8,
    indikator: 'Evaluasi reflektif kinerja penelitian DTPS dan rumusan tindak lanjut peningkatan output riset.',
    harkat: {
      skor4: 'Evaluasi 4 aspek dan tindak lanjut 5 aspek didukung bukti sahih.',
      skor3: 'Evaluasi 3 aspek dan tindak lanjut 4 aspek.',
      skor2: 'Evaluasi 2 aspek dan tindak lanjut 3 aspek.',
      skor1: 'Evaluasi < 2 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Monev Penelitian Tahunan LPPM UNIMEN', 'Matriks Tindak Lanjut Penguatan Klaster Riset Etnosains', 'Berita Acara Rapat Koordinasi Hibah Riset Tesis'],
    analisisAudit: 'Tindak lanjut berupa pendampingan klinik penulisan naskah artikel tesis terbukti melipatgandakan publikasi Sinta 2.',
    rekomendasiTindakLanjut: 'Tingkatkan pendanaan internal riset terapan sebesar 15% pada tahun 2027.',
    penanggungJawab: 'LPPM & Kaprodi'
  },

  // ----------------------------------------------------
  // KRITERIA 8: PENGABDIAN KEPADA MASYARAKAT (3 Elemen)
  // ----------------------------------------------------
  {
    nomor: 55,
    kriteriaId: 8,
    kriteriaNama: 'Pengabdian Kepada Masyarakat',
    namaElemen: 'Produktivitas Pengabdian kepada Masyarakat (PkM) DTPS',
    kategori: 'Proses',
    bobot: 2.0,
    skor: 4.0,
    indikator: 'DTPS memiliki produktivitas PkM dengan dana mandiri/PT, dana dalam negeri, dan dana luar negeri dalam 3 tahun terakhir (RI >= 0.07 atau RN >= 0.5).',
    harkat: {
      skor4: 'Rasio PkM dalam negeri RN >= 0.5 atau RI >= 0.07 dengan analisis 3 aspek terpenuhi.',
      skor3: 'Memenuhi PkM dana dalam negeri dan PT.',
      skor2: 'PkM dominan dana mandiri/PT.',
      skor1: 'PkM sangat minim.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Kontrak Program Kemitraan Masyarakat (PKM) Dosen Kemendikbudristek', 'Laporan PkM Pelatihan Pembelajaran Etnosains bagi Guru SD Se-Kabupaten Enrekang', 'SK Penugasan Pengabdian Masyarakat Berbasis Sekolah Laboratorium'],
    analisisAudit: 'Rata-rata setiap dosen melaksanakan 1.5 kegiatan PkM per tahun yang bermitra dengan dinas pendidikan dan KKG SD.',
    rekomendasiTindakLanjut: 'Kembangkan produk luaran PkM berupa video tutorial ber-HKI.',
    penanggungJawab: 'Unit PkM LPPM'
  },
  {
    nomor: 56,
    kriteriaId: 8,
    kriteriaNama: 'Pengabdian Kepada Masyarakat',
    namaElemen: 'Pelibatan Mahasiswa dalam PkM DTPS',
    kategori: 'Proses',
    bobot: 1.25,
    skor: 4.0,
    indikator: 'DTPS melibatkan mahasiswa program studi dalam kegiatan pengabdian kepada masyarakat (PPkDM >= 75%).',
    harkat: {
      skor4: 'PPkDM >= 75% kegiatan PkM melibatkan mahasiswa disertai analisis 3 aspek terpenuhi.',
      skor3: 'PPkDM < 75% dengan skor proporsional terhitung.',
      skor2: 'Pelibatan mahasiswa terbatas.',
      skor1: 'Tidak melibatkan mahasiswa.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Surat Tugas PkM Kolaboratif Dosen & Mahasiswa S2', 'Laporan Keterlibatan Mahasiswa sebagai Fasilitator Pelatihan Guru SD (PPkDM = 88.2%)', 'Logbook Aktivitas Pengabdian Kemasyarakatan Mahasiswa'],
    analisisAudit: '88.2% kegiatan PkM melibatkan mahasiswa magister sebagai narasumber pendamping dan pengembang instrumen.',
    rekomendasiTindakLanjut: 'Integrasikan kegiatan PkM mahasiswa dengan rekognisi SKS pengabdian masyarakat.',
    penanggungJawab: 'Kaprodi S2'
  },
  {
    nomor: 57,
    kriteriaId: 8,
    kriteriaNama: 'Pengabdian Kepada Masyarakat',
    namaElemen: 'Evaluasi & Refleksi Kriteria PkM serta Tindak Lanjut',
    kategori: 'Output',
    bobot: 1.5,
    skor: 3.8,
    indikator: 'Evaluasi komprehensif terhadap dampak sosial dan keberlanjutan PkM serta rumusan tindak lanjut penguatan sekolah mitra.',
    harkat: {
      skor4: 'Evaluasi 4 aspek dan tindak lanjut 5 aspek didukung bukti sahih.',
      skor3: 'Evaluasi 3 aspek dan tindak lanjut 4 aspek.',
      skor2: 'Evaluasi 2 aspek dan tindak lanjut 3 aspek.',
      skor1: 'Evaluasi < 2 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Monev PkM Tahunan dan Umpan Balik Sekolah Mitra', 'Surat Keterangan Kemanfaatan Program dari KKG SD Enrekang', 'Rencana Pengembangan Desa Binaan Pendidikan Berkelanjutan'],
    analisisAudit: 'Dampak program PkM nyata terlihat pada peningkatan kompetensi pedagogik 120 guru SD mitra.',
    rekomendasiTindakLanjut: 'Perluas desa binaan pendidikan di kawasan dataran tinggi Enrekang.',
    penanggungJawab: 'LPPM UNIMEN'
  },

  // ----------------------------------------------------
  // KRITERIA 9: PENJAMINAN MUTU (4 Elemen)
  // ----------------------------------------------------
  {
    nomor: 58,
    kriteriaId: 9,
    kriteriaNama: 'Penjaminan Mutu',
    namaElemen: 'Terbentuknya Unsur Pelaksana Penjaminan Mutu',
    kategori: 'Input',
    bobot: 1.75,
    skor: 4.0,
    indikator: 'UPPS memiliki unsur pelaksana penjaminan mutu yang tercermin dari: SK pembentukan unit, struktur organisasi, deskripsi kerja jelas, dan personel bersertifikasi auditor mutu (4 aspek).',
    harkat: {
      skor4: 'Memiliki unsur pelaksana penjaminan mutu di UPPS tercermin dari terpenuhinya 4 aspek secara paripurna.',
      skor3: 'Terpenuhi 3 aspek.',
      skor2: 'Terpenuhi 2 aspek.',
      skor1: 'Terpenuhi < 2 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['SK Rektor No. 018/UNIMEN/2024 tentang Gugus Penjaminan Mutu (GPM) Pascasarjana', 'Bagan Struktur Organisasi & Uraian Tugas GPM Pascasarjana', 'Sertifikat Auditor Mutu Internal (AMI) Kemendikbudristek Personel GPM'],
    analisisAudit: 'GPM Pascasarjana memiliki 3 auditor bersertifikasi nasional yang independen dan kompeten.',
    rekomendasiTindakLanjut: 'Kirim 1 auditor baru untuk sertifikasi Lead Auditor ISO 21001:2018.',
    penanggungJawab: 'Ketua GPM Pascasarjana'
  },
  {
    nomor: 59,
    kriteriaId: 9,
    kriteriaNama: 'Penjaminan Mutu',
    namaElemen: 'Ketersediaan Perangkat Penjaminan Mutu (SPMI)',
    kategori: 'Input',
    bobot: 2.25,
    skor: 4.0,
    indikator: 'PT/UPPS menetapkan 4 perangkat SPMI: Kebijakan SPMI, Manual PPEPP, Standar SPMI (SN Dikti + Standar Mandiri), dan Formulir/Instrumen SPMI dengan pemanfaatan sistem informasi andal.',
    harkat: {
      skor4: 'Menetapkan 4 perangkat SPMI lengkap (SN Dikti + Standar Perguruan Tinggi) dan memiliki TI lengkap dan andal.',
      skor3: 'Menetapkan 4 perangkat dan memiliki TI.',
      skor2: 'Hanya mencakup standar SN Dikti.',
      skor1: 'Menetapkan < 4 perangkat dan tidak memanfaatkan TI.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Buku Kebijakan SPMI UNIMEN Edisi 3 (Revisi 2025)', 'Manual Mutu Siklus PPEPP Standar Pendidikan Tinggi', 'Buku 28 Standar Mutu Pendidikan, Riset, Pengabdian, dan Tata Kelola', 'Kumpulan Formulir Audit & Rubrik Mutu Terintegrasi di SIMPRODI'],
    analisisAudit: 'Perangkat SPMI lengkap melampaui SN Dikti dengan penambahan standar kearifan lokal etnosains dan AI etis.',
    rekomendasiTindakLanjut: 'Kaji penyelarasan instrumen dengan standar akreditasi internasional.',
    penanggungJawab: 'Badan Penjaminan Mutu (BPM) UNIMEN'
  },
  {
    nomor: 60,
    kriteriaId: 9,
    kriteriaNama: 'Penjaminan Mutu',
    namaElemen: 'Pelaksanaan SPMI Siklus PPEPP (SYARAT UNGGUL)',
    kategori: 'Proses',
    bobot: 2.5,
    skor: 4.0,
    isSyaratUnggul: true,
    syaratUnggulTarget: 'Skor Asesor ≥ 3.50 (Pelaksanaan SPMI berbasis Teknologi Informasi melalui seluruh siklus PPEPP secara berkelanjutan)',
    indikator: 'PT/UPPS/PS melaksanakan SPMI dengan mengikuti 5 tahap siklus: Penetapan, Pelaksanaan, Evaluasi, Pengendalian, dan Peningkatan (PPEPP) standar pendidikan tinggi berbasis Teknologi Informasi (Syarat Unggul: Skor >= 3.50).',
    harkat: {
      skor4: 'Melaksanakan SPMI berbasis Teknologi Informasi melalui 5 siklus PPEPP secara penuh dan konsisten.',
      skor3: 'Melaksanakan SPMI melalui 5 siklus PPEPP non-IT.',
      skor2: 'Melaksanakan SPMI yang hanya mencakup standar SN Dikti.',
      skor1: 'Tidak melaksanakan SPMI melalui siklus PPEPP.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Audit Mutu Internal (AMI) Siklus IX Tahun Akademik 2025/2026', 'Risalah Rapat Tinjauan Manajemen (RTM) Pascasarjana', 'Bukti Pengendalian Kinerja & Peningkatan Target Publikasi di SIMPRODI'],
    analisisAudit: 'Siklus PPEPP dijalankan konsisten berbasis platform SIMPRODI dengan dashboard audit berkala yang transparan.',
    rekomendasiTindakLanjut: 'Pertahankan siklus audit semesteran untuk mempertahankan masa berlaku akreditasi unggul 5 tahun.',
    penanggungJawab: 'BPM & GPM Pascasarjana'
  },
  {
    nomor: 61,
    kriteriaId: 9,
    kriteriaNama: 'Penjaminan Mutu',
    namaElemen: 'Evaluasi & Refleksi Kriteria Penjaminan Mutu serta Tindak Lanjut',
    kategori: 'Output',
    bobot: 1.5,
    skor: 3.85,
    indikator: 'Evaluasi dan refleksi komprehensif terhadap efektivitas penjaminan mutu dan pelaksanaan tindak lanjut berkelanjutan dengan prinsip akuntabilitas, transparansi, efisiensi, dan nirlaba.',
    harkat: {
      skor4: 'Evaluasi memenuhi 4 aspek dan tindak lanjut memenuhi 5 aspek didukung bukti sahih.',
      skor3: 'Evaluasi 3 aspek dan tindak lanjut 4 aspek.',
      skor2: 'Evaluasi 2 aspek dan tindak lanjut 3 aspek.',
      skor1: 'Evaluasi < 1 aspek atau tindak lanjut < 3 aspek.'
    },
    statusCapaian: 'Melampaui Standar',
    buktiDokumen: ['Laporan Kaji Ulang Manajemen (Management Review) Pascasarjana', 'Matriks Efektivitas Tindak Lanjut Temuan Audit SPMI', 'Dokumentasi Diseminasi Hasil Evaluasi Mutu kepada Seluruh Dosen'],
    analisisAudit: 'Hasil evaluasi membuktikan peningkatan berkelanjutan (Kaizen) di seluruh lini tridharma program magister.',
    rekomendasiTindakLanjut: 'Gelar diseminasi praktik baik (best practices) penjaminan mutu kepada program studi lain di UNIMEN.',
    penanggungJawab: 'Direktur Program Pascasarjana & GPM'
  }
];

/**
 * Menghitung Nilai Akreditasi (NA) kumulatif:
 * NA = sum(skor_i * bobot_i)
 */
export function hitungNilaiAkreditasi(elemenList: ElemenMatriksBuku4[]): number {
  const total = elemenList.reduce((acc, el) => acc + (el.skor * el.bobot), 0);
  return Math.round(total * 10) / 10;
}

/**
 * Menentukan status akreditasi dan masa berlaku berdasarkan Tabel 1.2 Buku 4
 */
export function evaluasiStatusAkreditasi(na: number, syaratList: SyaratPerluUnggulItem[]): {
  status: 'Terakreditasi Unggul' | 'Terakreditasi' | 'Tidak Terakreditasi';
  masaBerlakuTahun: 5 | 3 | 0;
  memenuhiSyarat3Tahun: boolean;
  memenuhiSyarat5Tahun: boolean;
  keterangan: string;
  rekomendasiUtama: string;
} {
  const memenuhiSyarat3Tahun = syaratList.every((s) => s.status3Tahun);
  const memenuhiSyarat5Tahun = syaratList.every((s) => s.status5Tahun);

  if (na >= 361) {
    if (memenuhiSyarat3Tahun && memenuhiSyarat5Tahun) {
      return {
        status: 'Terakreditasi Unggul',
        masaBerlakuTahun: 5,
        memenuhiSyarat3Tahun: true,
        memenuhiSyarat5Tahun: true,
        keterangan: 'Selamat! Program Studi memenuhi syarat Nilai Akreditasi (NA ≥ 361) dan seluruh 5 Syarat Perlu Terakreditasi Unggul masa berlaku 5 Tahun.',
        rekomendasiUtama: 'Pertahankan keunggulan mutu Tridharma dan siapkan akreditasi internasional FIBAA/ASIIN.'
      };
    } else if (memenuhiSyarat3Tahun) {
      return {
        status: 'Terakreditasi Unggul',
        masaBerlakuTahun: 3,
        memenuhiSyarat3Tahun: true,
        memenuhiSyarat5Tahun: false,
        keterangan: 'Program Studi Terakreditasi Unggul masa berlaku 3 Tahun. Beberapa indikator syarat 5 tahun perlu dipenuhi sebelum perpanjangan.',
        rekomendasiUtama: 'Fokus pada pemenuhan syarat 5 tahun (penambahan Guru Besar dan peningkatan publikasi Scopus DTPS).'
      };
    } else {
      return {
        status: 'Terakreditasi',
        masaBerlakuTahun: 5,
        memenuhiSyarat3Tahun: false,
        memenuhiSyarat5Tahun: false,
        keterangan: 'Nilai Akreditasi mencukupi (NA ≥ 361), namun belum memenuhi Syarat Perlu Terakreditasi Unggul sehingga berstatus Terakreditasi (5 Tahun).',
        rekomendasiUtama: 'Tingkatkan pemenuhan 5 syarat perlu unggul (publikasi dosen, karya mahasiswa, dan asesmen CPL).'
      };
    }
  } else if (na >= 321) {
    if (memenuhiSyarat3Tahun) {
      return {
        status: 'Terakreditasi Unggul',
        masaBerlakuTahun: 3,
        memenuhiSyarat3Tahun: true,
        memenuhiSyarat5Tahun: false,
        keterangan: 'Program Studi berhak memperoleh status Terakreditasi Unggul masa berlaku 3 Tahun (321 ≤ NA < 361 dan Syarat 3 Tahun terpenuhi).',
        rekomendasiUtama: 'Tingkatkan skor elemen Tridharma hingga mencapai NA ≥ 361 untuk meraih predikat Unggul 5 Tahun.'
      };
    } else {
      return {
        status: 'Terakreditasi',
        masaBerlakuTahun: 5,
        memenuhiSyarat3Tahun: false,
        memenuhiSyarat5Tahun: false,
        keterangan: 'Program Studi berstatus Terakreditasi (Masa Berlaku 5 Tahun).',
        rekomendasiUtama: 'Lakukan perbaikan pada elemen-elemen berbobot besar di Kriteria Pendidikan dan Penelitian.'
      };
    }
  } else if (na >= 200) {
    return {
      status: 'Terakreditasi',
      masaBerlakuTahun: 5,
      memenuhiSyarat3Tahun: false,
      memenuhiSyarat5Tahun: false,
      keterangan: 'Program Studi berstatus Terakreditasi (200 ≤ NA < 321).',
      rekomendasiUtama: 'Lakukan pembenahan menyeluruh pada kurikulum OBE dan penjaminan mutu SPMI PPEPP.'
    };
  } else {
    return {
      status: 'Tidak Terakreditasi',
      masaBerlakuTahun: 0,
      memenuhiSyarat3Tahun: false,
      memenuhiSyarat5Tahun: false,
      keterangan: 'Nilai Akreditasi di bawah 200 (Tidak Terakreditasi).',
      rekomendasiUtama: 'Segera lakukan revitalisasi tata pamong, kualifikasi dosen, dan penyelenggaraan perkuliahan.'
    };
  }
}

/**
 * Menghasilkan rekap ringkas per kriteria
 */
export function getKriteriaSummaries(elemenList: ElemenMatriksBuku4[]): KriteriaSummary[] {
  return KRITERIA_LIST.map((k) => {
    const elemenKriteria = elemenList.filter((e) => e.kriteriaId === k.id);
    const skorTerbobot = elemenKriteria.reduce((acc, e) => acc + (e.skor * e.bobot), 0);
    const skorRataRata = elemenKriteria.length > 0
      ? elemenKriteria.reduce((acc, e) => acc + e.skor, 0) / elemenKriteria.length
      : 0;
    const persenCapaian = (skorRataRata / 4) * 100;

    return {
      id: k.id,
      kode: k.kode,
      nama: k.nama,
      deskripsi: `Kriteria ${k.id} mencakup ${k.jumlahElemen} elemen penilaian dengan total bobot ${k.bobot}%.`,
      jumlahElemen: k.jumlahElemen,
      totalBobot: k.bobot,
      skorRataRata: Math.round(skorRataRata * 100) / 100,
      skorTerbobot: Math.round(skorTerbobot * 100) / 100,
      persenCapaian: Math.round(persenCapaian * 10) / 10,
      statusUnggul: skorRataRata >= 3.5,
      warna: k.warna
    };
  });
}
