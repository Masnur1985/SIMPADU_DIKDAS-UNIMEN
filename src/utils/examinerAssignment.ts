import { Dosen, Mahasiswa, JalurTesisData, DefenseSlot } from '../types';

export interface ExaminerCandidateScore {
  dosen: Dosen;
  skor: number;
  alasan: string;
  peranRekomendasi: 'Penguji 1 (Ahli Bidang/Substansi)' | 'Penguji 2 (Ahli Metodologi/Evaluasi)';
  hasConflict: boolean;
  conflictDetail?: string;
  currentExaminerLoad: number;
}

export interface ExaminerRecommendation {
  penguji1: Dosen;
  penguji2: Dosen;
  skorKecocokan: number;
  alasanPenguji1: string;
  alasanPenguji2: string;
  rankedCandidates: ExaminerCandidateScore[];
}

/**
 * Stopwords bahasa Indonesia untuk ekstraksi kata kunci judul tesis
 */
const INDO_STOPWORDS = new Set([
  'dan', 'di', 'ke', 'dari', 'yang', 'untuk', 'pada', 'dengan', 'adalah',
  'sebagai', 'dalam', 'oleh', 'atau', 'ini', 'itu', 'terhadap', 'siswa',
  'sekolah', 'dasar', 'sd', 'kelas', 'pengembangan', 'efektivitas', 'pengaruh',
  'analisis', 'peningkatan', 'studi', 'tahun', 'pembelajaran', 'berbasis'
]);

/**
 * Kamus asosiasi kata kunci keahlian dosen berdasarkan konsentrasi dan bidang studi Pascasarjana UNIMEN
 */
const EXPERTISE_DICTIONARY: Record<string, string[]> = {
  'Pembelajaran IPA SD': ['ipa', 'sains', 'etnosains', 'inkuiri', 'saintifik', 'eksperimen', 'alam', 'lingkungan', 'biologi', 'fisika'],
  'Pembelajaran Matematika SD': ['matematika', 'numerasi', 'pmri', 'pecahan', 'geometri', 'etnomatematika', 'kalkulasi', 'manipulatif', 'logika'],
  'Pembelajaran Bahasa Indonesia SD': ['bahasa', 'literasi', 'membaca', 'menulis', 'fonemik', 'sastra', 'cerita', 'multimodal', 'komunikasi'],
  'Pembelajaran IPS SD': ['ips', 'sosial', 'budaya', 'massenrempulu', 'kearifan', 'mitigasi', 'bencana', 'etnopedagogi', 'masyarakat'],
  'Pembelajaran PKn SD': ['pkn', 'pancasila', 'kewargaan', 'karakter', 'moral', 'nilai', 'kewarganegaraan', 'hukum', 'sikap'],
  'Pendidikan Inklusif SD': ['inklusif', 'inklusivitas', 'abk', 'disabilitas', 'psikologi', 'perkembangan', 'diferensiasi', 'khusus'],
  'Inovasi Kurikulum & Kebijakan': ['kurikulum', 'obe', 'evaluasi', 'kebijakan', 'kepemimpinan', 'manajemen', 'mutu', 'kkni', 'standar'],
  'TIK & Media Digital SD': ['tik', 'ai', 'digital', 'media', 'multimedia', 'interaktif', 'komputer', 'steam', 'teknologi', 'aplikasi']
};

/**
 * Algoritma Cerdas Penetapan Dewan Penguji Berdasarkan Kesesuaian Keahlian (Expertise-Based Examiner Matching)
 */
export function findBestExaminersForThesis(
  thesis: JalurTesisData,
  candidateMhs: Mahasiswa,
  allDosen: Dosen[],
  activeSlots: DefenseSlot[],
  slotDate?: string,
  slotTimeStart?: string,
  slotTimeEnd?: string,
  targetSlotId?: string
): ExaminerRecommendation {
  // 1. Dapatkan daftar dosen pembimbing yang dilarang menjadi penguji
  const supervisorIds = new Set<string>([
    thesis.pembimbing1Id,
    thesis.pembimbing2Id,
    candidateMhs.pembimbing1Id,
    candidateMhs.pembimbing2Id,
  ].filter(Boolean));

  // 2. Ekstraksi kata kunci dari judul tesis dan konsentrasi
  const titleTokens = thesis.judulTesis
    .toLowerCase()
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !INDO_STOPWORDS.has(w));

  const konsentrasiKeywords = EXPERTISE_DICTIONARY[thesis.konsentrasi] || [];

  // 3. Hitung beban penguji berjalan dari setiap dosen
  const examinerLoadMap = new Map<string, number>();
  allDosen.forEach((d) => examinerLoadMap.set(d.id, 0));

  activeSlots.forEach((slot) => {
    if (slot.status === 'Terjadwal' || slot.status === 'Berlangsung') {
      if (slot.penguji1Id) examinerLoadMap.set(slot.penguji1Id, (examinerLoadMap.get(slot.penguji1Id) || 0) + 1);
      if (slot.penguji2Id) examinerLoadMap.set(slot.penguji2Id, (examinerLoadMap.get(slot.penguji2Id) || 0) + 1);
    }
  });

  // 4. Skor dan evaluasi setiap calon penguji
  const scoredCandidates: ExaminerCandidateScore[] = allDosen
    .filter((dosen) => !supervisorIds.has(dosen.id))
    .map((dosen) => {
      const keahlianLower = (dosen.keahlian || '').toLowerCase();
      let score = 50; // Skor dasar kelayakan dosen magister
      const reasonBullets: string[] = [];

      // A. Kesesuaian dengan Konsentrasi Tesis
      let konsentrasiMatchCount = 0;
      konsentrasiKeywords.forEach((kw) => {
        if (keahlianLower.includes(kw)) konsentrasiMatchCount++;
      });
      if (konsentrasiMatchCount > 0) {
        const bonus = Math.min(30, konsentrasiMatchCount * 12);
        score += bonus;
        reasonBullets.push(`Keahlian spesifik bidang ${thesis.konsentrasi} (+${bonus}%)`);
      }

      // B. Kesesuaian Token Kata Kunci Judul Tesis
      let titleMatchCount = 0;
      titleTokens.forEach((token) => {
        if (keahlianLower.includes(token)) titleMatchCount++;
      });
      if (titleMatchCount > 0) {
        const bonus = Math.min(25, titleMatchCount * 8);
        score += bonus;
        reasonBullets.push(`Relevansi langsung dengan kata kunci judul riset (+${bonus}%)`);
      }

      // C. Bobot Peran Khusus (Metodologi & Evaluasi Pascasarjana)
      const isMethodologyExpert = keahlianLower.includes('metodologi') || keahlianLower.includes('statistika');
      const isEvaluationExpert = keahlianLower.includes('evaluasi') || keahlianLower.includes('asesmen') || keahlianLower.includes('mutu');
      const isCurriculumExpert = keahlianLower.includes('kurikulum') || keahlianLower.includes('kebijakan');

      if (isMethodologyExpert) {
        score += 15;
        reasonBullets.push('Ahli Metodologi Riset & Statistika Pendidikan (+15%)');
      }
      if (isEvaluationExpert) {
        score += 12;
        reasonBullets.push('Ahli Evaluasi Pembelajaran & Penjaminan Mutu (+12%)');
      }
      if (isCurriculumExpert) {
        score += 10;
        reasonBullets.push('Ahli Desain Kurikulum & Kerangka Capaian Pembelajaran (+10%)');
      }

      // D. Faktor Keadilan Beban Kerja (Workload Balancing)
      const currentLoad = examinerLoadMap.get(dosen.id) || 0;
      if (currentLoad > 0) {
        const penalty = Math.min(15, currentLoad * 3);
        score -= penalty;
        reasonBullets.push(`Penyeimbang beban (${currentLoad} sidang aktif, -${penalty}%)`);
      } else {
        score += 5;
        reasonBullets.push('Prioritas distribusi beban (belum ada beban sidang aktif, +5%)');
      }

      // E. Cek Konflik Jadwal (Schedule Conflict Detection)
      let hasConflict = false;
      let conflictDetail: string | undefined;

      if (slotDate && slotTimeStart && slotTimeEnd) {
        const conflictingSlot = activeSlots.find((s) => {
          if (s.id === targetSlotId) return false;
          if (s.status !== 'Terjadwal' && s.status !== 'Berlangsung') return false;
          if (s.tanggal !== slotDate) return false;
          
          // Cek bentrok jam
          const isOverlap = !(slotTimeEnd <= s.waktuMulai || slotTimeStart >= s.waktuSelesai);
          if (!isOverlap) return false;

          return s.penguji1Id === dosen.id || s.penguji2Id === dosen.id || s.pembimbing1Id === dosen.id || s.pembimbing2Id === dosen.id;
        });

        if (conflictingSlot) {
          hasConflict = true;
          conflictDetail = `Bentrok dengan sidang di ${conflictingSlot.ruang} (${conflictingSlot.waktuMulai} - ${conflictingSlot.waktuSelesai} WITA)`;
          score -= 35; // Penalti besar jika bentrok jam
        }
      }

      // Tentukan peran rekomendasi
      const peran: 'Penguji 1 (Ahli Bidang/Substansi)' | 'Penguji 2 (Ahli Metodologi/Evaluasi)' =
        konsentrasiMatchCount > 0 || titleMatchCount > 0
          ? 'Penguji 1 (Ahli Bidang/Substansi)'
          : 'Penguji 2 (Ahli Metodologi/Evaluasi)';

      const normalizedScore = Math.max(40, Math.min(99, Math.round(score)));

      return {
        dosen,
        skor: normalizedScore,
        alasan: reasonBullets.join(' • ') || 'Kesesuaian kompetensi umum magister pendidikan dasar.',
        peranRekomendasi: peran,
        hasConflict,
        conflictDetail,
        currentExaminerLoad: currentLoad,
      };
    })
    .sort((a, b) => {
      // Prioritaskan yang tidak memiliki bentrok
      if (a.hasConflict !== b.hasConflict) return a.hasConflict ? 1 : -1;
      return b.skor - a.skor;
    });

  // 5. Pilih Penguji 1 (Ketua Penguji / Ahli Substansi Terbaik)
  const candidatePenguji1 =
    scoredCandidates.find((c) => c.peranRekomendasi === 'Penguji 1 (Ahli Bidang/Substansi)' && !c.hasConflict) ||
    scoredCandidates[0] || {
      dosen: allDosen[0],
      skor: 85,
      alasan: 'Dosen ahli bidang ilmu prodi',
      peranRekomendasi: 'Penguji 1 (Ahli Bidang/Substansi)',
      hasConflict: false,
      currentExaminerLoad: 0,
    };

  // 6. Pilih Penguji 2 (Sekretaris Penguji / Ahli Metodologi atau Evaluasi Berbeda)
  const candidatePenguji2 =
    scoredCandidates.find(
      (c) =>
        c.dosen.id !== candidatePenguji1.dosen.id &&
        (c.peranRekomendasi === 'Penguji 2 (Ahli Metodologi/Evaluasi)' ||
          c.dosen.keahlian.toLowerCase().includes('metodologi') ||
          c.dosen.keahlian.toLowerCase().includes('evaluasi')) &&
        !c.hasConflict
    ) ||
    scoredCandidates.find((c) => c.dosen.id !== candidatePenguji1.dosen.id && !c.hasConflict) ||
    scoredCandidates.find((c) => c.dosen.id !== candidatePenguji1.dosen.id) || {
      dosen: allDosen[1] || allDosen[0],
      skor: 80,
      alasan: 'Dosen penilai metodologi riset',
      peranRekomendasi: 'Penguji 2 (Ahli Metodologi/Evaluasi)',
      hasConflict: false,
      currentExaminerLoad: 0,
    };

  const avgScore = Math.round((candidatePenguji1.skor + candidatePenguji2.skor) / 2);

  return {
    penguji1: candidatePenguji1.dosen,
    penguji2: candidatePenguji2.dosen,
    skorKecocokan: avgScore,
    alasanPenguji1: `${candidatePenguji1.dosen.nama}: ${candidatePenguji1.alasan}`,
    alasanPenguji2: `${candidatePenguji2.dosen.nama}: ${candidatePenguji2.alasan}`,
    rankedCandidates: scoredCandidates,
  };
}
