import {
  DosenLuaranAkreditasiItem,
  MahasiswaKaryaAkreditasiItem,
  DokumenAkreditasiItem,
  KategoriLuaranDosen,
  KategoriKaryaMahasiswa,
  StatusVerifikasiDokumenAkreditasi
} from '../types/akreditasi';
import { generatePemetaanRubrikDokumen } from './akreditasiDokumenData';

export const INITIAL_DOSEN_LUARAN_AKREDITASI: DosenLuaranAkreditasiItem[] = [
  {
    id: 'dl-01',
    dosenId: 'dos-1',
    dosenNama: 'Dr. Masnur, S.Pd., M.Pd.',
    dosenNidn: '0912058501',
    kategori: 'Publikasi Ilmiah',
    judul: 'Ethnoscience-Integrated Differentiated Instruction Model for Strengthening Critical Numeracy in Rural Elementary Schools',
    skemaAtauPenerbit: 'Jurnal Prima Edukasia (Sinta 2)',
    indeksasiAtauJenis: 'Sinta 2 (Terakreditasi Dikti)',
    tahun: '2026',
    peranPenulis: 'Ketua / Penulis Pertama',
    pelibatanMahasiswa: true,
    jumlahMahasiswaTerlibat: 2,
    namaMahasiswaTerlibat: ['Pirman', 'Nur Resi'],
    sumberDana: 'Dalam Negeri / Kemendikbudristek',
    nominalDanaRp: 38500000,
    nomorKontrakAtauSertifikat: 'DOI: 10.21831/jpe.v14i1.71204',
    tautanBukti: 'https://journal.uny.ac.id/index.php/jpe',
    namaFileBukti: 'Artikel_JPE_Sinta2_Dr_Masnur_2026.pdf',
    ukuranFileBukti: '2.4 MB',
    elemenAkreditasiNomor: 51,
    kriteriaKode: 'K7',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-dl-01',
    verifiedBy: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)',
    tanggalVerifikasi: '2026-02-18',
    catatanVerifikasi: 'Valid mendukung SPU-5 (Elemen #51 Publikasi DTPS Sinta 2) dengan pelibatan 2 mahasiswa bimbingan.',
    tanggalInput: '2026-02-15'
  },
  {
    id: 'dl-02',
    dosenId: 'dos-1',
    dosenNama: 'Dr. Masnur, S.Pd., M.Pd.',
    dosenNidn: '0912058501',
    kategori: 'Penelitian',
    judul: 'Pengembangan Asesmen Diagnostik Literasi-Numerasi Adaptif Berbasis Kearifan Lokal Massenrempulu untuk Sekolah Dasar',
    skemaAtauPenerbit: 'Hibah Penelitian Terapan Kemendikbudristek (BIMA)',
    indeksasiAtauJenis: 'Hibah Nasional Kompetitif',
    tahun: '2025',
    peranPenulis: 'Ketua / Penulis Pertama',
    pelibatanMahasiswa: true,
    jumlahMahasiswaTerlibat: 3,
    namaMahasiswaTerlibat: ['Pirman', 'Sudarsi Surya Dharma', 'Nur Resi'],
    sumberDana: 'Dalam Negeri / Kemendikbudristek',
    nominalDanaRp: 112000000,
    nomorKontrakAtauSertifikat: '089/E5/PG.02.00.PL/2025',
    tautanBukti: 'https://bima.kemdikbud.go.id',
    namaFileBukti: 'Kontrak_dan_Laporan_Akhir_Hibah_BIMA_Masnur_2025.pdf',
    ukuranFileBukti: '5.8 MB',
    elemenAkreditasiNomor: 49,
    kriteriaKode: 'K7',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-dl-02',
    verifiedBy: 'Ketua LPPM UNIMEN',
    tanggalVerifikasi: '2026-01-22',
    catatanVerifikasi: 'Kontrak resmi BIMA dan bukti pelibatan 3 mahasiswa S2 dalam penyusunan tesis payung riset.',
    tanggalInput: '2026-01-20'
  },
  {
    id: 'dl-03',
    dosenId: 'dos-1',
    dosenNama: 'Dr. Masnur, S.Pd., M.Pd.',
    dosenNidn: '0912058501',
    kategori: 'HKI',
    judul: 'Modul Ajar & Instrumen Asesmen Diagnostik Kurikulum Merdeka Berbasis Nilai Islam Berkemajuan untuk Guru SD',
    skemaAtauPenerbit: 'DJKI Kementerian Hukum dan HAM RI',
    indeksasiAtauJenis: 'Hak Cipta (Buku Panduan / Modul)',
    tahun: '2026',
    peranPenulis: 'Inventor Utama',
    pelibatanMahasiswa: true,
    jumlahMahasiswaTerlibat: 2,
    namaMahasiswaTerlibat: ['Asri', 'Musriani'],
    sumberDana: 'Internal PT',
    nominalDanaRp: 15000000,
    nomorKontrakAtauSertifikat: 'EC00202604182',
    tautanBukti: 'https://pdki-indonesia.dgip.go.id',
    namaFileBukti: 'Sertifikat_HKI_EC00202604182_Modul_Asesmen_SD.pdf',
    ukuranFileBukti: '1.7 MB',
    elemenAkreditasiNomor: 51,
    kriteriaKode: 'K7',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-dl-03',
    verifiedBy: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)',
    tanggalVerifikasi: '2026-02-20',
    catatanVerifikasi: 'Sertifikat pencatatan ciptaan DJKI sahih dan terintegrasi pada mata kuliah Kurikulum & Inovasi Pembelajaran.',
    tanggalInput: '2026-02-19'
  },
  {
    id: 'dl-04',
    dosenId: 'dos-1',
    dosenNama: 'Dr. Masnur, S.Pd., M.Pd.',
    dosenNidn: '0912058501',
    kategori: 'PKM',
    judul: 'Pendampingan Penyusunan Modul P5 & Pembelajaran Terdiferensiasi Bagi KKG Sekolah Dasar Wilayah Terpencil Kabupaten Enrekang',
    skemaAtauPenerbit: 'PkM Kemitraan Masyarakat LPPM UNIMEN',
    indeksasiAtauJenis: 'PkM Terintegrasi Hasil Riset',
    tahun: '2025',
    peranPenulis: 'Ketua / Penulis Pertama',
    pelibatanMahasiswa: true,
    jumlahMahasiswaTerlibat: 4,
    namaMahasiswaTerlibat: ['Pirman', 'Jusriana', 'Lestari', 'Rosita'],
    sumberDana: 'Internal PT',
    nominalDanaRp: 24000000,
    nomorKontrakAtauSertifikat: '041/LPPM-PKM/UNIMEN/2025',
    tautanBukti: 'https://lppm.unimen.ac.id',
    namaFileBukti: 'Laporan_PKM_KKG_Enrekang_2025.pdf',
    ukuranFileBukti: '4.1 MB',
    elemenAkreditasiNomor: 55,
    kriteriaKode: 'K8',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-dl-04',
    verifiedBy: 'Dr. Drs. Yunus Busa, M.Si.',
    tanggalVerifikasi: '2026-01-30',
    catatanVerifikasi: 'Mendukung Kriteria 8 (Elemen #55 & #56 Pelibatan Mahasiswa dalam PkM).',
    tanggalInput: '2026-01-28'
  },
  {
    id: 'dl-05',
    dosenId: 'dos-15',
    dosenNama: 'Dr. Nurdin, M.Si.',
    dosenNidn: '0910077901',
    kategori: 'Paten Sederhana',
    judul: 'Alat Peraga Papan Manipulatif Etnomatematika Enrekang Berbasis Sensor NFC untuk Pemahaman Pecahan Siswa SD',
    skemaAtauPenerbit: 'Sentra HKI UNIMEN & DJKI Kemenkumham RI',
    indeksasiAtauJenis: 'Paten Sederhana (Alat/Media Pembelajaran)',
    tahun: '2026',
    peranPenulis: 'Inventor Utama',
    pelibatanMahasiswa: true,
    jumlahMahasiswaTerlibat: 2,
    namaMahasiswaTerlibat: ['Sudarsi Surya Dharma', 'Lestari'],
    sumberDana: 'Dalam Negeri / Kemendikbudristek',
    nominalDanaRp: 45000000,
    nomorKontrakAtauSertifikat: 'IDS000008941',
    tautanBukti: 'https://pdki-indonesia.dgip.go.id',
    namaFileBukti: 'Sertifikat_Paten_Sederhana_Etnomatematika_SD.pdf',
    ukuranFileBukti: '3.2 MB',
    elemenAkreditasiNomor: 51,
    kriteriaKode: 'K7',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-dl-05',
    verifiedBy: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)',
    tanggalVerifikasi: '2026-02-22',
    catatanVerifikasi: 'Paten sederhana terdaftar dengan pelibatan 2 mahasiswa konsentrasi Matematika SD.',
    tanggalInput: '2026-02-20'
  },
  {
    id: 'dl-06',
    dosenId: 'dos-11',
    dosenNama: 'Dr. Elihami, S.Pd., M.Pd.I., Ph.D.',
    dosenNidn: '0918048201',
    kategori: 'Publikasi Ilmiah',
    judul: 'Integrating Progressive Islamic Character Values into Inquiry-Based Primary Science Learning: A Multi-Site Case Study',
    skemaAtauPenerbit: 'Journal of Educational Studies (Scopus Q2)',
    indeksasiAtauJenis: 'Scopus Q2 / WoS',
    tahun: '2025',
    peranPenulis: 'Corresponding Author',
    pelibatanMahasiswa: true,
    jumlahMahasiswaTerlibat: 2,
    namaMahasiswaTerlibat: ['Azzizah Muliyawati', 'Nur Ridha'],
    sumberDana: 'Luar Negeri',
    nominalDanaRp: 65000000,
    nomorKontrakAtauSertifikat: 'DOI: 10.1080/03055698.2025.2419801',
    tautanBukti: 'https://www.scopus.com',
    namaFileBukti: 'Artikel_Scopus_Q2_Elihami_2025.pdf',
    ukuranFileBukti: '2.9 MB',
    elemenAkreditasiNomor: 51,
    kriteriaKode: 'K7',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-dl-06',
    verifiedBy: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)',
    tanggalVerifikasi: '2026-02-05',
    catatanVerifikasi: 'Publikasi internasional bereputasi Q2 mendukung pemenuhan SPU-5 DTPS.',
    tanggalInput: '2026-02-02'
  },
  {
    id: 'dl-07',
    dosenId: 'dos-6',
    dosenNama: 'Dr. H. Baharuddin, S.Pd., M.Pd.',
    dosenNidn: '0915077201',
    kategori: 'Publikasi Ilmiah',
    judul: 'Kepemimpinan Instruksional Kepala Sekolah Dasar Inklusif di Wilayah Kepulauan dan Pegunungan Sulawesi Selatan',
    skemaAtauPenerbit: 'Cakrawala Pendidikan (Scopus Q2 / Sinta 1)',
    indeksasiAtauJenis: 'Scopus Q2 & Sinta 1',
    tahun: '2025',
    peranPenulis: 'Ketua / Penulis Pertama',
    pelibatanMahasiswa: true,
    jumlahMahasiswaTerlibat: 1,
    namaMahasiswaTerlibat: ['Jusriana'],
    sumberDana: 'Dalam Negeri / Kemendikbudristek',
    nominalDanaRp: 52000000,
    nomorKontrakAtauSertifikat: 'DOI: 10.21831/cp.v44i2.68310',
    tautanBukti: 'https://journal.uny.ac.id/index.php/cp',
    namaFileBukti: 'Artikel_Cakrawala_Pendidikan_Baharuddin.pdf',
    ukuranFileBukti: '3.0 MB',
    elemenAkreditasiNomor: 51,
    kriteriaKode: 'K7',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-dl-07',
    verifiedBy: 'Dr. Masnur, S.Pd., M.Pd.',
    tanggalVerifikasi: '2026-02-06',
    catatanVerifikasi: 'Tautan DOI aktif dan tercatat pada profil SINTA DTPS.',
    tanggalInput: '2026-02-04'
  },
  {
    id: 'dl-08',
    dosenId: 'dos-14',
    dosenNama: 'Dr. Ismail, S.Pd., M.Pd.',
    dosenNidn: '0904098101',
    kategori: 'Paten Sederhana',
    judul: 'Sistem Asisten Tutor AI Adaptif Luring untuk Pendampingan Literasi Membaca Permulaan Siswa SD Daerah 3T',
    skemaAtauPenerbit: 'DJKI Kemenkumham RI (Permohonan Paten Sederhana)',
    indeksasiAtauJenis: 'Paten Sederhana (Perangkat Lunak/Sistem)',
    tahun: '2026',
    peranPenulis: 'Inventor Utama',
    pelibatanMahasiswa: true,
    jumlahMahasiswaTerlibat: 2,
    namaMahasiswaTerlibat: ['Muhammad Idrus', 'Asri'],
    sumberDana: 'Internal PT',
    nominalDanaRp: 32000000,
    nomorKontrakAtauSertifikat: 'S00202601842',
    tautanBukti: 'https://pdki-indonesia.dgip.go.id',
    namaFileBukti: 'Sertifikat_Permohonan_Paten_AI_Literasi_Ismail.pdf',
    ukuranFileBukti: '2.1 MB',
    elemenAkreditasiNomor: 51,
    kriteriaKode: 'K7',
    statusValidasiAkreditasi: 'Menunggu Verifikasi',
    syncedDocId: 'dok-sync-dl-08',
    tanggalInput: '2026-02-26'
  },
  {
    id: 'dl-09',
    dosenId: 'dos-25',
    dosenNama: 'Dr. Dian Firdiani, S.Pd., M.Pd.',
    dosenNidn: '0920048601',
    kategori: 'PKM',
    judul: 'Pelatihan Praktikum IPA Inkuiri Berbasis Bahan Alam Lokal untuk Guru SD Muhammadiyah Se-Kabupaten Enrekang',
    skemaAtauPenerbit: 'PkM Dana Internal Pascasarjana UNIMEN',
    indeksasiAtauJenis: 'PkM Berbasis Inovasi Pembelajaran',
    tahun: '2026',
    peranPenulis: 'Ketua / Penulis Pertama',
    pelibatanMahasiswa: true,
    jumlahMahasiswaTerlibat: 3,
    namaMahasiswaTerlibat: ['Azzizah Muliyawati', 'Nur Ridha'],
    sumberDana: 'Internal PT',
    nominalDanaRp: 18500000,
    nomorKontrakAtauSertifikat: '018/LPPM-PKM/2026',
    tautanBukti: 'https://lppm.unimen.ac.id',
    namaFileBukti: 'Laporan_PKM_Inkuiri_IPA_DianFirdiani.pdf',
    ukuranFileBukti: '3.5 MB',
    elemenAkreditasiNomor: 55,
    kriteriaKode: 'K8',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-dl-09',
    verifiedBy: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)',
    tanggalVerifikasi: '2026-02-24',
    catatanVerifikasi: 'Bukti dokumentasi kegiatan, berita acara kemitraan sekolah, dan luaran modul lengkap.',
    tanggalInput: '2026-02-21'
  }
];

export const INITIAL_MAHASISWA_KARYA_AKREDITASI: MahasiswaKaryaAkreditasiItem[] = [
  {
    id: 'mk-01',
    mahasiswaId: 'mhs-25-01',
    mahasiswaNim: '732586122023',
    mahasiswaNama: 'Pirman',
    angkatan: '2025/2025',
    konsentrasi: 'Pembelajaran IPS SD',
    kategori: 'Jurnal Sinta 2',
    judul: 'Model Pembelajaran IPS Kontekstual Berbasis Kearifan Lokal Maccera Manurung untuk Penguatan Karakter Sosial Siswa Sekolah Dasar',
    namaJurnalAtauNomorPaten: 'Jurnal Pendidikan Progresif (Sinta 2)',
    indeksAtauJenisHki: 'Jurnal Nasional Terakreditasi Sinta 2',
    peranPenulis: 'Penulis Pertama',
    dosenPembimbingPendampingId: 'dos-1',
    dosenPembimbingPendampingNama: 'Dr. Masnur, S.Pd., M.Pd.',
    tahunTerbit: '2026',
    statusPublikasi: 'Published',
    nomorDoiAtauSertifikatHki: 'DOI: 10.23960/jpp.v16.i1.202604',
    tautanBukti: 'https://jurnal.fkip.unila.ac.id/index.php/jpp',
    namaFileBukti: 'Artikel_Published_Pirman_Sinta2_2026.pdf',
    ukuranFileBukti: '1.8 MB',
    elemenAkreditasiNomor: 14,
    kriteriaKode: 'K3',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-mk-01',
    verifiedBy: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)',
    tanggalVerifikasi: '2026-02-18',
    catatanVerifikasi: 'Memenuhi SPU-4 (Elemen #14): Mahasiswa S2 sebagai penulis pertama di Jurnal Terakreditasi Sinta 2.',
    tanggalInput: '2026-02-14'
  },
  {
    id: 'mk-02',
    mahasiswaId: 'mhs-25-02',
    mahasiswaNim: '732586122001',
    mahasiswaNama: 'Asri',
    angkatan: '2025/2025',
    konsentrasi: 'Pembelajaran Bahasa Indonesia SD',
    kategori: 'Jurnal Sinta 2',
    judul: 'Penerapan Strategi Literasi Multimodal Berbasis Cerita Rakyat Sulawesi Selatan dalam Meningkatkan Keterampilan Membaca Pemahaman Siswa SD',
    namaJurnalAtauNomorPaten: 'Jurnal Basicedu (Sinta 3 / Accepted Sinta 2 Mimbar Sekolah Dasar)',
    indeksAtauJenisHki: 'Jurnal Nasional Terakreditasi Sinta 2',
    peranPenulis: 'Penulis Pertama',
    dosenPembimbingPendampingId: 'dos-6',
    dosenPembimbingPendampingNama: 'Dr. H. Baharuddin, S.Pd., M.Pd.',
    tahunTerbit: '2026',
    statusPublikasi: 'Accepted / LoA',
    nomorDoiAtauSertifikatHki: 'LoA-MSD-2026/088',
    tautanBukti: 'https://ejournal.upi.edu/index.php/mimbar',
    namaFileBukti: 'LoA_dan_Naskah_Asri_Mimbar_SD_Sinta2.pdf',
    ukuranFileBukti: '2.2 MB',
    elemenAkreditasiNomor: 14,
    kriteriaKode: 'K3',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-mk-02',
    verifiedBy: 'Dr. Masnur, S.Pd., M.Pd.',
    tanggalVerifikasi: '2026-02-20',
    catatanVerifikasi: 'LoA resmi dari Jurnal Mimbar Sekolah Dasar (Sinta 2) telah diverifikasi.',
    tanggalInput: '2026-02-18'
  },
  {
    id: 'mk-03',
    mahasiswaId: 'mhs-25-03',
    mahasiswaNim: '732586122017',
    mahasiswaNama: 'Sudarsi Surya Dharma',
    angkatan: '2025/2025',
    konsentrasi: 'Pembelajaran Matematika SD',
    kategori: 'Jurnal Sinta 3',
    judul: 'Eksplorasi Etnomatematika Anyaman Bambu Enrekang sebagai Konteks Pembelajaran Geometri Bangun Datar di Sekolah Dasar',
    namaJurnalAtauNomorPaten: 'Jurnal Elemen / Jurnal Riset Pendidikan Dasar (Sinta 3)',
    indeksAtauJenisHki: 'Jurnal Nasional Terakreditasi Sinta 3',
    peranPenulis: 'Penulis Pertama',
    dosenPembimbingPendampingId: 'dos-15',
    dosenPembimbingPendampingNama: 'Dr. Nurdin, M.Si.',
    tahunTerbit: '2026',
    statusPublikasi: 'Published',
    nomorDoiAtauSertifikatHki: 'DOI: 10.29408/jel.v12i1.29812',
    tautanBukti: 'https://e-journal.hamzanwadi.ac.id/index.php/jel',
    namaFileBukti: 'Artikel_Published_Sudarsi_Sinta3_2026.pdf',
    ukuranFileBukti: '1.9 MB',
    elemenAkreditasiNomor: 14,
    kriteriaKode: 'K3',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-mk-03',
    verifiedBy: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)',
    tanggalVerifikasi: '2026-02-21',
    catatanVerifikasi: 'Artikel Sinta 3 terbit penuh, mahasiswa sebagai penulis pertama.',
    tanggalInput: '2026-02-19'
  },
  {
    id: 'mk-04',
    mahasiswaId: 'mhs-25-04',
    mahasiswaNim: '732586122006',
    mahasiswaNama: 'Azzizah Muliyawati',
    angkatan: '2025/2025',
    konsentrasi: 'Pembelajaran IPA SD',
    kategori: 'Paten HKI',
    judul: 'Kit Mini Lab Etnosains Pengolahan Dangke untuk Pembelajaran Perubahan Wujud Zat & Bioteknologi Sederhana Kelas V SD',
    namaJurnalAtauNomorPaten: 'DJKI Kementerian Hukum & HAM RI (Paten Sederhana & HKI)',
    indeksAtauJenisHki: 'Paten / Paten Sederhana Terdaftar DJKI',
    peranPenulis: 'Inventor Utama',
    dosenPembimbingPendampingId: 'dos-11',
    dosenPembimbingPendampingNama: 'Dr. Elihami, S.Pd., M.Pd.I., Ph.D.',
    tahunTerbit: '2026',
    statusPublikasi: 'Granted / Terdaftar DJKI',
    nomorDoiAtauSertifikatHki: 'EC0020261902 / IDS000009124',
    tautanBukti: 'https://pdki-indonesia.dgip.go.id',
    namaFileBukti: 'Sertifikat_HKI_Paten_Kit_Etnosains_Azzizah.pdf',
    ukuranFileBukti: '1.4 MB',
    elemenAkreditasiNomor: 14,
    kriteriaKode: 'K3',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-mk-04',
    verifiedBy: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)',
    tanggalVerifikasi: '2026-02-22',
    catatanVerifikasi: 'Sertifikat Paten HKI resmi DJKI valid untuk pemenuhan SPU-4 LAMDIK.',
    tanggalInput: '2026-02-20'
  },
  {
    id: 'mk-05',
    mahasiswaId: 'mhs-25-05',
    mahasiswaNim: '732586122005',
    mahasiswaNama: 'Jusriana',
    angkatan: '2025/2025',
    konsentrasi: 'Pembelajaran PKn SD',
    kategori: 'Jurnal Sinta 3',
    judul: 'Penguatan Profil Pelajar Pancasila Dimensi Berkebinekaan Global Melalui Model Value Clarification Technique di Sekolah Dasar',
    namaJurnalAtauNomorPaten: 'Jurnal Pendidikan Kewarganegaraan Undiksha (Sinta 3)',
    indeksAtauJenisHki: 'Jurnal Nasional Terakreditasi Sinta 3',
    peranPenulis: 'Penulis Pertama',
    dosenPembimbingPendampingId: 'dos-2',
    dosenPembimbingPendampingNama: 'Dr. Drs. Yunus Busa, M.Si.',
    tahunTerbit: '2026',
    statusPublikasi: 'Published',
    nomorDoiAtauSertifikatHki: 'DOI: 10.23887/jpku.v14i1.74102',
    tautanBukti: 'https://ejournal.undiksha.ac.id/index.php/JJPP',
    namaFileBukti: 'Artikel_Jusriana_PKn_Sinta3.pdf',
    ukuranFileBukti: '1.6 MB',
    elemenAkreditasiNomor: 14,
    kriteriaKode: 'K3',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-mk-05',
    verifiedBy: 'Dr. Masnur, S.Pd., M.Pd.',
    tanggalVerifikasi: '2026-02-23',
    catatanVerifikasi: 'Publikasi mahasiswa penulis pertama terindeks Sinta 3.',
    tanggalInput: '2026-02-21'
  },
  {
    id: 'mk-06',
    mahasiswaId: 'mhs-25-06',
    mahasiswaNim: '732586122019',
    mahasiswaNama: 'Musriani',
    angkatan: '2025/2025',
    konsentrasi: 'Pembelajaran Bahasa Indonesia SD',
    kategori: 'Hak Cipta Modul',
    judul: 'Buku Bergambar Interaktif Dwi-Bahasa (Indonesia-Enrekang) untuk Peningkatan Kosakata Awal Siswa Kelas Rendah SD',
    namaJurnalAtauNomorPaten: 'DJKI Kemenkumham RI (Hak Cipta HKI Buku Anak)',
    indeksAtauJenisHki: 'Hak Cipta HKI Terdaftar',
    peranPenulis: 'Inventor Utama',
    dosenPembimbingPendampingId: 'dos-18',
    dosenPembimbingPendampingNama: 'Dr. Mustakim, S.Pd., M.Pd.',
    tahunTerbit: '2026',
    statusPublikasi: 'Granted / Terdaftar DJKI',
    nomorDoiAtauSertifikatHki: 'EC00202607451',
    tautanBukti: 'https://pdki-indonesia.dgip.go.id',
    namaFileBukti: 'Sertifikat_HKI_Buku_Bergambar_Musriani.pdf',
    ukuranFileBukti: '2.0 MB',
    elemenAkreditasiNomor: 14,
    kriteriaKode: 'K3',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-mk-06',
    verifiedBy: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)',
    tanggalVerifikasi: '2026-02-24',
    catatanVerifikasi: 'HKI karya inovatif pembelajaran Bahasa Indonesia SD terverifikasi.',
    tanggalInput: '2026-02-22'
  },
  {
    id: 'mk-07',
    mahasiswaId: 'mhs-25-07',
    mahasiswaNim: '732586122007',
    mahasiswaNama: 'Nur Resi',
    angkatan: '2025/2025',
    konsentrasi: 'Pembelajaran IPS SD',
    kategori: 'Jurnal Sinta 3',
    judul: 'Integrasi Peta Digital Interaktif Kebencanaan Gunung Latimojong dalam Pembelajaran IPS Sekolah Dasar',
    namaJurnalAtauNomorPaten: 'Jurnal Cakrawala Pendas (Sinta 3)',
    indeksAtauJenisHki: 'Jurnal Nasional Terakreditasi Sinta 3',
    peranPenulis: 'Penulis Pertama',
    dosenPembimbingPendampingId: 'dos-1',
    dosenPembimbingPendampingNama: 'Dr. Masnur, S.Pd., M.Pd.',
    tahunTerbit: '2026',
    statusPublikasi: 'Accepted / LoA',
    nomorDoiAtauSertifikatHki: 'LoA-JCP-2026-0192',
    tautanBukti: 'https://unma.ac.id/jurnal/index.php/cp',
    namaFileBukti: 'LoA_Jurnal_Cakrawala_Pendas_NurResi.pdf',
    ukuranFileBukti: '1.3 MB',
    elemenAkreditasiNomor: 14,
    kriteriaKode: 'K3',
    statusValidasiAkreditasi: 'Menunggu Verifikasi',
    syncedDocId: 'dok-sync-mk-07',
    tanggalInput: '2026-02-25'
  },
  {
    id: 'mk-08',
    mahasiswaId: 'mhs-25-08',
    mahasiswaNim: '732586122002',
    mahasiswaNama: 'Lestari',
    angkatan: '2025/2025',
    konsentrasi: 'Pembelajaran Matematika SD',
    kategori: 'Jurnal Sinta 2',
    judul: 'Scaffolding Kognitif Berbasis Masalah Terbuka untuk Mengatasi Miskonsepsi Operasi Hitung Pecahan Siswa SD',
    namaJurnalAtauNomorPaten: 'Al-Bidayah: Jurnal Pendidikan Dasar Islam (Sinta 2)',
    indeksAtauJenisHki: 'Jurnal Nasional Terakreditasi Sinta 2',
    peranPenulis: 'Penulis Pertama',
    dosenPembimbingPendampingId: 'dos-6',
    dosenPembimbingPendampingNama: 'Dr. H. Baharuddin, S.Pd., M.Pd.',
    tahunTerbit: '2026',
    statusPublikasi: 'Published',
    nomorDoiAtauSertifikatHki: 'DOI: 10.14421/al-bidayah.v18i1.9201',
    tautanBukti: 'https://jurnal.albidayah.id',
    namaFileBukti: 'Artikel_Lestari_AlBidayah_Sinta2.pdf',
    ukuranFileBukti: '2.1 MB',
    elemenAkreditasiNomor: 14,
    kriteriaKode: 'K3',
    statusValidasiAkreditasi: 'Terverifikasi Akreditasi',
    syncedDocId: 'dok-sync-mk-08',
    verifiedBy: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)',
    tanggalVerifikasi: '2026-02-25',
    catatanVerifikasi: 'Valid terindeks Sinta 2 penulis pertama. Memperkuat rasio SPU-4 prodi.',
    tanggalInput: '2026-02-23'
  }
];

export const mapKategoriDosenToElemen = (
  kategori: KategoriLuaranDosen
): { elemenNomor: number; kriteriaId: number; kriteriaKode: 'K7' | 'K8' } => {
  switch (kategori) {
    case 'Penelitian':
      return { elemenNomor: 49, kriteriaId: 7, kriteriaKode: 'K7' };
    case 'PKM':
      return { elemenNomor: 55, kriteriaId: 8, kriteriaKode: 'K8' };
    case 'Publikasi Ilmiah':
      return { elemenNomor: 51, kriteriaId: 7, kriteriaKode: 'K7' };
    case 'HKI':
    case 'Paten Sederhana':
      return { elemenNomor: 51, kriteriaId: 7, kriteriaKode: 'K7' };
    default:
      return { elemenNomor: 51, kriteriaId: 7, kriteriaKode: 'K7' };
  }
};

export const mapKategoriMahasiswaToElemen = (
  _kategori: KategoriKaryaMahasiswa
): { elemenNomor: number; kriteriaId: number; kriteriaKode: 'K3' } => {
  return { elemenNomor: 14, kriteriaId: 3, kriteriaKode: 'K3' };
};

const computeDeterministicHash = (seed: string): string => {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const part = hash.toString(16).padStart(8, '0');
  return `${part}${part}${part}${part}${part}${part}${part}${part}`.slice(0, 64);
};

const mapValidasiToDocStatus = (
  status: 'Menunggu Verifikasi' | 'Terverifikasi Akreditasi' | 'Perlu Dilengkapi'
): StatusVerifikasiDokumenAkreditasi => {
  if (status === 'Terverifikasi Akreditasi') return 'Terverifikasi Tim Mutu';
  if (status === 'Perlu Dilengkapi') return 'Perlu Dilengkapi';
  return 'Menunggu Verifikasi';
};

export const buildSyncedDokumenFromDosenLuaran = (
  item: DosenLuaranAkreditasiItem
): DokumenAkreditasiItem => {
  const docId = item.syncedDocId || `dok-sync-${item.id}`;
  const isSpu5 =
    item.elemenAkreditasiNomor === 51 &&
    (item.kategori === 'Publikasi Ilmiah' || item.kategori === 'HKI' || item.kategori === 'Paten Sederhana');
  const kriteriaId = item.kriteriaKode === 'K8' ? 8 : 7;
  const namaDokumen = `[${item.kategori} DTPS] ${item.judul}`;
  const statusVerifikasi = mapValidasiToDocStatus(item.statusValidasiAkreditasi);

  return {
    id: docId,
    elemenNomor: item.elemenAkreditasiNomor,
    kriteriaId,
    kriteriaKode: item.kriteriaKode,
    namaDokumen,
    namaFile: item.namaFileBukti || `Bukti_${item.kategori.replace(/\s+/g, '_')}_${item.id}.pdf`,
    ukuranFile: item.ukuranFileBukti || '2.0 MB',
    tanggalUnggah: item.tanggalInput || new Date().toISOString().split('T')[0],
    jenisDokumen: 'Bukti Implementasi & Laporan Kinerja',
    nomorSurat: item.nomorKontrakAtauSertifikat,
    tautanDokumen: item.tautanBukti || '#',
    pengunggahNama: item.dosenNama,
    pengunggahRole: `Dosen DTPS (NIDN ${item.dosenNidn})`,
    statusVerifikasi,
    verifikatorNama: item.verifiedBy,
    tanggalVerifikasi: item.tanggalVerifikasi,
    catatanVerifikasi:
      item.catatanVerifikasi ||
      `Tersinkronisasi otomatis dari Modul Luaran Dosen (${item.kategori} • ${item.indeksasiAtauJenis} • Pelibatan ${item.jumlahMahasiswaTerlibat} Mhs).`,
    kontribusiSkor: isSpu5 ? 'Syarat Perlu Unggul' : 'Mendukung Skor 4 (Unggul)',
    sha256Hash: computeDeterministicHash(`${item.id}-${item.judul}-${item.tahun}`),
    nomorRegistrasiArsip: `REG-DOS-${item.tahun}-${item.id.toUpperCase()}`,
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(
      item.elemenAkreditasiNomor,
      'Bukti Implementasi & Laporan Kinerja',
      namaDokumen
    ),
    ...(statusVerifikasi === 'Terverifikasi Tim Mutu'
      ? {
          penilaianReviewer: {
            reviewerNama: item.verifiedBy || 'Tim Audit Mutu Internal GPMF',
            reviewerRole: 'Auditor Internal LAMDIK Pascasarjana',
            tanggalPenilaian: item.tanggalVerifikasi || item.tanggalInput,
            komponenPenilaian: generatePemetaanRubrikDokumen(
              item.elemenAkreditasiNomor,
              'Bukti Implementasi & Laporan Kinerja',
              namaDokumen
            ),
            skorAkhirDokumen: 4.0,
            predikatDokumen: 'Unggul (Skor 4)',
            catatanKeseluruhan:
              item.catatanVerifikasi ||
              `Luaran ${item.kategori} dosen memenuhi standar mutu LAMDIK ${item.kriteriaKode} Elemen #${item.elemenAkreditasiNomor}.`,
            sudahDinilai: true
          }
        }
      : {})
  };
};

export const buildSyncedDokumenFromMahasiswaKarya = (
  item: MahasiswaKaryaAkreditasiItem
): DokumenAkreditasiItem => {
  const docId = item.syncedDocId || `dok-sync-${item.id}`;
  const namaDokumen = `[Karya Mhs S2 • ${item.kategori}] ${item.judul}`;
  const statusVerifikasi = mapValidasiToDocStatus(item.statusValidasiAkreditasi);

  return {
    id: docId,
    elemenNomor: item.elemenAkreditasiNomor || 14,
    kriteriaId: 3,
    kriteriaKode: 'K3',
    namaDokumen,
    namaFile: item.namaFileBukti || `Bukti_${item.kategori.replace(/\s+/g, '_')}_${item.mahasiswaNim}.pdf`,
    ukuranFile: item.ukuranFileBukti || '1.8 MB',
    tanggalUnggah: item.tanggalInput || new Date().toISOString().split('T')[0],
    jenisDokumen: 'Bukti Implementasi & Laporan Kinerja',
    nomorSurat: item.nomorDoiAtauSertifikatHki,
    tautanDokumen: item.tautanBukti || '#',
    pengunggahNama: `${item.mahasiswaNama} (NIM ${item.mahasiswaNim})`,
    pengunggahRole: `Mahasiswa S2 Angkatan ${item.angkatan}`,
    statusVerifikasi,
    verifikatorNama: item.verifiedBy,
    tanggalVerifikasi: item.tanggalVerifikasi,
    catatanVerifikasi:
      item.catatanVerifikasi ||
      `Tersinkronisasi otomatis dari Portofolio Karya Inovatif & Publikasi Mahasiswa (${item.kategori} • ${item.peranPenulis} • ${item.statusPublikasi}).`,
    kontribusiSkor: 'Syarat Perlu Unggul',
    sha256Hash: computeDeterministicHash(`${item.id}-${item.mahasiswaNim}-${item.judul}`),
    nomorRegistrasiArsip: `REG-MHS-${item.tahunTerbit}-${item.id.toUpperCase()}`,
    komponenRubrikOtomatis: generatePemetaanRubrikDokumen(
      item.elemenAkreditasiNomor || 14,
      'Bukti Implementasi & Laporan Kinerja',
      namaDokumen
    ),
    ...(statusVerifikasi === 'Terverifikasi Tim Mutu'
      ? {
          penilaianReviewer: {
            reviewerNama: item.verifiedBy || 'Tim Audit Mutu Internal GPMF',
            reviewerRole: 'Auditor Internal LAMDIK Pascasarjana',
            tanggalPenilaian: item.tanggalVerifikasi || item.tanggalInput,
            komponenPenilaian: generatePemetaanRubrikDokumen(
              item.elemenAkreditasiNomor || 14,
              'Bukti Implementasi & Laporan Kinerja',
              namaDokumen
            ),
            skorAkhirDokumen: 4.0,
            predikatDokumen: 'Unggul (Skor 4)',
            catatanKeseluruhan:
              item.catatanVerifikasi ||
              `Karya ${item.kategori} atas nama ${item.mahasiswaNama} mendukung ketercapaian SPU-4 Elemen #14 LAMDIK.`,
            sudahDinilai: true
          }
        }
      : {})
  };
};
