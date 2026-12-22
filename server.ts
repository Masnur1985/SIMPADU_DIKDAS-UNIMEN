import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import http from 'node:http';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface CpmkInputItem {
  id?: string;
  kode: string;
  deskripsi: string;
  ikCpl?: string;
  level?: string;
}

interface AnalyzeRpsBody {
  courseKode?: string;
  courseNama?: string;
  sks?: number;
  semester?: number;
  dosenPengampuNama?: string;
  cplTerkait?: string[];
  cpmkList?: CpmkInputItem[];
  fileName?: string;
  fileDataUrl?: string;
  rpsText?: string;
}

function extractTextFromDocxBuffer(buf: Buffer): string {
  try {
    let offset = 0;
    const chunks: string[] = [];
    while (offset + 30 <= buf.length) {
      const sig = buf.readUInt32LE(offset);
      if (sig !== 0x04034b50) {
        const nextSig = buf.indexOf(Buffer.from([0x50, 0x4b, 0x03, 0x04]), offset + 1);
        if (nextSig === -1) break;
        offset = nextSig;
        continue;
      }
      const compressionMethod = buf.readUInt16LE(offset + 8);
      const compressedSize = buf.readUInt32LE(offset + 18);
      const fileNameLength = buf.readUInt16LE(offset + 26);
      const extraFieldLength = buf.readUInt16LE(offset + 28);
      const nameStart = offset + 30;
      const nameEnd = nameStart + fileNameLength;
      const entryName = buf.subarray(nameStart, nameEnd).toString('utf8');
      const dataStart = nameEnd + extraFieldLength;
      const dataEnd = compressedSize > 0 ? dataStart + compressedSize : buf.length;

      if (entryName === 'word/document.xml' && dataStart < buf.length) {
        let xmlText = '';
        if (compressionMethod === 0) {
          xmlText = buf.subarray(dataStart, dataEnd).toString('utf8');
        } else if (compressionMethod === 8) {
          const slice = buf.subarray(dataStart, dataEnd);
          const inflated = zlib.inflateRawSync(slice);
          xmlText = inflated.toString('utf8');
        }
        if (xmlText) {
          const plain = xmlText
            .replace(/<\/w:tr>/g, '\n')
            .replace(/<\/w:p>/g, '\n')
            .replace(/<w:tab\/>/g, ' | ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/[ \t]+/g, ' ')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
          if (plain) chunks.push(plain);
        }
        break;
      }
      offset = Math.max(dataEnd, offset + 30);
    }
    return chunks.join('\n').trim();
  } catch {
    return '';
  }
}

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const match = /^data:([^;,]+)(?:;[^,]*)?;base64,(.+)$/s.exec(dataUrl.trim());
  if (!match) return null;
  return {
    mimeType: match[1].toLowerCase(),
    base64: match[2].replace(/\s+/g, '')
  };
}

function resolvePort(): number {
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--port' && argv[i + 1]) {
      const parsed = Number(argv[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    } else if (argv[i].startsWith('--port=')) {
      const parsed = Number(argv[i].split('=')[1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  if (process.env.NODE_ENV !== 'production') {
    return 3000;
  }
  const envPort = Number(process.env.PORT);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const port = resolvePort();

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString()
    });
  });

  app.post('/api/ai/analyze-rps-cpmk', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error:
            'GEMINI_API_KEY belum tersedia di environment server. Pastikan API key Gemini sudah dikonfigurasi pada panel Secrets.'
        });
      }

      const body = (req.body || {}) as AnalyzeRpsBody;
      const courseKode = String(body.courseKode || '').trim();
      const courseNama = String(body.courseNama || '').trim();
      const cpmkList = Array.isArray(body.cpmkList) ? body.cpmkList : [];
      const cplTerkait = Array.isArray(body.cplTerkait) ? body.cplTerkait : [];

      if (!courseKode || !courseNama) {
        return res.status(400).json({
          error: 'Data mata kuliah (kode dan nama) wajib disertakan untuk analisis RPS.'
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });

      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
      let extractedDocText = String(body.rpsText || '').trim();

      if (body.fileDataUrl && typeof body.fileDataUrl === 'string') {
        const parsed = parseDataUrl(body.fileDataUrl);
        if (parsed) {
          const isInlineSupported =
            parsed.mimeType === 'application/pdf' ||
            parsed.mimeType.startsWith('image/');

          if (isInlineSupported) {
            parts.push({
              inlineData: {
                mimeType: parsed.mimeType,
                data: parsed.base64
              }
            });
          } else if (
            parsed.mimeType.startsWith('text/') ||
            parsed.mimeType === 'application/json'
          ) {
            const decodedText = Buffer.from(parsed.base64, 'base64').toString('utf8');
            extractedDocText = [extractedDocText, decodedText].filter(Boolean).join('\n\n');
          } else if (
            parsed.mimeType.includes('wordprocessingml') ||
            (body.fileName || '').toLowerCase().endsWith('.docx')
          ) {
            const docxBuf = Buffer.from(parsed.base64, 'base64');
            const docxText = extractTextFromDocxBuffer(docxBuf);
            if (docxText) {
              extractedDocText = [extractedDocText, docxText].filter(Boolean).join('\n\n');
            } else {
              return res.status(400).json({
                error:
                  'Berkas DOCX tidak dapat diekstrak teksnya secara langsung. Mohon unggah berkas RPS berformat PDF atau tempelkan ringkasan isi RPS ke kolom teks.'
              });
            }
          }
        }
      }

      if (parts.length === 0 && extractedDocText.length < 20) {
        return res.status(400).json({
          error:
            'Unggah dokumen RPS (PDF/TXT/DOCX/Gambar) atau isi deskripsi rencana pertemuan RPS terlebih dahulu sebelum menjalankan analisis AI.'
        });
      }

      const cpmkSpec =
        cpmkList.length > 0
          ? cpmkList
              .map(
                (c, i) =>
                  `${i + 1}. ${c.kode} (${c.ikCpl || 'CPL Prodi'}, Level ${c.level || 'C4'}): ${c.deskripsi}`
              )
              .join('\n')
          : 'Gunakan CPMK standar KKNI Level 8 untuk mata kuliah terkait.';

      const promptText = `Anda adalah pakar Kurikulum Outcome-Based Education (OBE) KKNI Level 8 Program Studi Magister (S2) Pendidikan Dasar Universitas Muhammadiyah Enrekang.

Tugas Anda: Menganalisis Rencana Pembelajaran Semester (RPS) yang dilampirkan/dituliskan oleh dosen pengampu mata kuliah berikut dan menentukan indikator pengukuran CPL dan CPMK yang spesifik, terukur, serta operasional untuk setiap pertemuan (Pertemuan 1 hingga Pertemuan 16).

IDENTITAS MATA KULIAH:
- Kode / Nama MK: [${courseKode}] ${courseNama}
- SKS / Semester: ${body.sks || 3} SKS / Semester ${body.semester || 1}
- Dosen Pengampu: ${body.dosenPengampuNama || 'Tim Dosen Pengampu S2 Dikdas'}
- CPL Terkait Prodi: ${cplTerkait.length > 0 ? cplTerkait.join(', ') : 'CPL 1, CPL 2'}
- Daftar CPMK Resmi MK:
${cpmkSpec}
- Nama Berkas RPS: ${body.fileName || 'Dokumen RPS Mata Kuliah'}
${extractedDocText ? `\nISI / CATATAN DOKUMEN RPS:\n${extractedDocText.slice(0, 28000)}` : ''}

ATURAN PENENTUAN INDIKATOR & PEMBOBOTAN:
1. Susun tepat 16 pertemuan (pertemuanKe 1 sampai 16). Pertemuan 8 adalah Evaluasi Tengah Semester (UTS) dan Pertemuan 16 adalah Evaluasi Akhir Semester (UAS).
2. Setiap pertemuan HARUS memiliki:
   - topikMateri: topik spesifik dari RPS (jangan generik bila tertulis di RPS)
   - subCpmk: kode & ringkasan Sub-CPMK pertemuan tersebut
   - cpmkKode: WAJIB merujuk ke salah satu kode CPMK resmi MK di atas (mis. "${cpmkList[0]?.kode || 'CPMK 1'}")
   - cplKode: kode CPL terkait (mis. "${cplTerkait[0] || 'CPL 1'}")
   - taksonomiBloom: level Bloom/Anderson S2 (mis. "C4 - Analisis", "C5 - Evaluasi", "C6 - Kreasi", "A4 - Karakterisasi")
   - indikatorPengukuran: indikator kinerja terukur yang mengamati perilaku/produk mahasiswa pada pertemuan tersebut
   - metodePenilaian: salah satu jenis penilaian (mis. "Partisipasi & Diskusi", "Tugas T1", "UTS", "Tugas T2", "Proyek T3", "UAS", "Kuis Analitik", "Observasi Praktik")
   - bobotPersen: bobot kontribusi pertemuan ini terhadap nilai akhir MK (pastikan jumlah bobotPersen seluruh 16 pertemuan = 100%)
   - kriteriaRubrik: acuan rubrik/deskriptor penilaian singkat untuk dosen saat memberi skor pertemuan ini.
3. Berikan juga bobotKomponenDisarankan (partisipasi, tugas1, uts, tugas2, proyekT3, uas) dengan total tepat 100% yang konsisten dengan RPS dosen.
4. Berikan rekomendasiCpmkWeights untuk tiap CPMK mata kuliah ini agar total bobot CPMK = 100%.`;

      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction:
            'Anda adalah asisten perancang asesmen OBE Pascasarjana Pendidikan Dasar. Selalu keluarkan JSON valid bahasa Indonesia yang presisi, operasional, dan selaras dengan isi RPS dosen.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              ringkasanPenyelarasan: {
                type: Type.STRING,
                description:
                  'Ringkasan 2-3 kalimat keselarasan materi RPS dengan pengukuran CPMK/CPL dan distribusi asesmen dosen.'
              },
              bobotKomponenDisarankan: {
                type: Type.OBJECT,
                properties: {
                  partisipasi: { type: Type.NUMBER },
                  tugas1: { type: Type.NUMBER },
                  uts: { type: Type.NUMBER },
                  tugas2: { type: Type.NUMBER },
                  proyekT3: { type: Type.NUMBER },
                  uas: { type: Type.NUMBER }
                },
                required: ['partisipasi', 'tugas1', 'uts', 'tugas2', 'proyekT3', 'uas']
              },
              rekomendasiCpmkWeights: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    cpmkKode: { type: Type.STRING },
                    cplKode: { type: Type.STRING },
                    bobotPersen: { type: Type.NUMBER },
                    komponenSumber: { type: Type.STRING }
                  },
                  required: ['cpmkKode', 'cplKode', 'bobotPersen', 'komponenSumber']
                }
              },
              indikatorPertemuan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    pertemuanKe: { type: Type.INTEGER },
                    topikMateri: { type: Type.STRING },
                    subCpmk: { type: Type.STRING },
                    cpmkKode: { type: Type.STRING },
                    cplKode: { type: Type.STRING },
                    taksonomiBloom: { type: Type.STRING },
                    indikatorPengukuran: { type: Type.STRING },
                    metodePenilaian: { type: Type.STRING },
                    bobotPersen: { type: Type.NUMBER },
                    kriteriaRubrik: { type: Type.STRING }
                  },
                  required: [
                    'pertemuanKe',
                    'topikMateri',
                    'subCpmk',
                    'cpmkKode',
                    'cplKode',
                    'taksonomiBloom',
                    'indikatorPengukuran',
                    'metodePenilaian',
                    'bobotPersen',
                    'kriteriaRubrik'
                  ]
                }
              }
            },
            required: [
              'ringkasanPenyelarasan',
              'bobotKomponenDisarankan',
              'rekomendasiCpmkWeights',
              'indikatorPertemuan'
            ]
          }
        }
      });

      const rawText = (response.text || '').trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'Model Gemini tidak mengembalikan respons JSON untuk dokumen RPS.'
        });
      }

      const parsedResult = JSON.parse(rawText);

      // Normalize 16 meetings order cleanly
      const rawMeetings = Array.isArray(parsedResult.indikatorPertemuan)
        ? parsedResult.indikatorPertemuan
        : [];
      const sortedMeetings = rawMeetings
        .map((m: Record<string, unknown>, idx: number) => ({
          pertemuanKe: Number(m.pertemuanKe) || idx + 1,
          topikMateri: String(m.topikMateri || `Pertemuan ${idx + 1}`),
          subCpmk: String(m.subCpmk || `Sub-CPMK ${idx + 1}`),
          cpmkKode: String(m.cpmkKode || cpmkList[0]?.kode || 'CPMK 1'),
          cplKode: String(m.cplKode || cplTerkait[0] || 'CPL 1'),
          taksonomiBloom: String(m.taksonomiBloom || 'C4 - Analisis'),
          indikatorPengukuran: String(m.indikatorPengukuran || ''),
          metodePenilaian: String(m.metodePenilaian || 'Partisipasi & Diskusi'),
          bobotPersen: Math.max(0, Math.round(Number(m.bobotPersen || 0) * 10) / 10),
          kriteriaRubrik: String(m.kriteriaRubrik || ''),
          isAiGenerated: true
        }))
        .sort((a: { pertemuanKe: number }, b: { pertemuanKe: number }) => a.pertemuanKe - b.pertemuanKe);

      // Normalize 6-component weights to sum exactly to 100
      const w = parsedResult.bobotKomponenDisarankan || {};
      const rawWeights = {
        partisipasi: Math.max(0, Number(w.partisipasi ?? 10)),
        tugas1: Math.max(0, Number(w.tugas1 ?? 15)),
        uts: Math.max(0, Number(w.uts ?? 20)),
        tugas2: Math.max(0, Number(w.tugas2 ?? 15)),
        proyekT3: Math.max(0, Number(w.proyekT3 ?? 15)),
        uas: Math.max(0, Number(w.uas ?? 25))
      };
      const weightSum =
        rawWeights.partisipasi +
        rawWeights.tugas1 +
        rawWeights.uts +
        rawWeights.tugas2 +
        rawWeights.proyekT3 +
        rawWeights.uas;
      const bobotKomponenDisarankan =
        weightSum > 0 && Math.abs(weightSum - 100) > 0.5
          ? {
              partisipasi: Math.round((rawWeights.partisipasi / weightSum) * 100),
              tugas1: Math.round((rawWeights.tugas1 / weightSum) * 100),
              uts: Math.round((rawWeights.uts / weightSum) * 100),
              tugas2: Math.round((rawWeights.tugas2 / weightSum) * 100),
              proyekT3: Math.round((rawWeights.proyekT3 / weightSum) * 100),
              uas:
                100 -
                (Math.round((rawWeights.partisipasi / weightSum) * 100) +
                  Math.round((rawWeights.tugas1 / weightSum) * 100) +
                  Math.round((rawWeights.uts / weightSum) * 100) +
                  Math.round((rawWeights.tugas2 / weightSum) * 100) +
                  Math.round((rawWeights.proyekT3 / weightSum) * 100))
            }
          : rawWeights;

      return res.json({
        ringkasanPenyelarasan: String(parsedResult.ringkasanPenyelarasan || ''),
        bobotKomponenDisarankan,
        rekomendasiCpmkWeights: Array.isArray(parsedResult.rekomendasiCpmkWeights)
          ? parsedResult.rekomendasiCpmkWeights
          : [],
        indikatorPertemuan: sortedMeetings,
        modelUsed: 'gemini-4-hydrogen',
        analyzedAt: new Date().toISOString()
      });
    } catch (error) {
      const errMsg =
        error instanceof Error ? error.message : 'Gagal menganalisis dokumen RPS dengan Gemini AI.';
      console.error('[/api/ai/analyze-rps-cpmk]', error);
      return res.status(500).json({ error: errMsg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const isHmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      plugins: isHmrDisabled
        ? [
            {
              name: 'ai-studio-disable-vite-ws',
              enforce: 'post',
              transform(code, id) {
                if (id.includes('/vite/dist/client/client.mjs')) {
                  return code
                    .replace('await wsTransport.connect(handlers);', 'return;')
                    .replace('await wsTransport.disconnect();', 'return;')
                    .replace('wsTransport.send(data);', 'return;');
                }
              }
            }
          ]
        : undefined,
      server: {
        middlewareMode: true,
        ws: isHmrDisabled ? false : undefined,
        hmr: isHmrDisabled ? false : { server: httpServer },
        watch: isHmrDisabled ? null : undefined
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output tidak ditemukan.');
      }
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`SIMPRODI Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
