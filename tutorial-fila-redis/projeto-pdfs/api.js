import express from 'express';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { conectar } from './redis.js';
import { K, publicar } from './chaves.js';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const uploads = path.join(aqui, 'uploads');
mkdirSync(uploads, { recursive: true });

const client = await conectar();
const app = express();
const upload = multer({
  dest: uploads,
  limits: { fileSize: 20 * 1024 * 1024, files: 10 },
  fileFilter: (req, arquivo, aceitar) => aceitar(null, arquivo.mimetype === 'application/pdf')
});

app.use(express.static(path.join(aqui, 'public')));

app.post('/pdfs', upload.array('arquivos', 10), async (req, res) => {
  try {
    if (!req.files?.length) return res.status(400).json({ erro: 'Envie ao menos um arquivo PDF.' });
    const criados = [];
    for (const arquivo of req.files) {
      const id = randomUUID();
      const agora = Date.now();
      const nome = Buffer.from(arquivo.originalname, 'latin1').toString('utf8');
      await client.multi()
        .hSet(K.job(id), {
          id, nome, caminho: arquivo.path, bytes: String(arquivo.size),
          status: 'na_fila', tentativas: '0', pagina: '0', criadoEm: String(agora)
        })
        .zAdd(K.jobs, { score: agora, value: id })
        .lPush(K.fila, id)
        .exec();
      await publicar(client, 'na_fila', { id, nome });
      criados.push({ id, nome });
    }
    res.status(202).json(criados);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Não foi possível registrar os PDFs.' });
  }
});

app.get('/pdfs/:id', async (req, res) => {
  const job = await client.hGetAll(K.job(req.params.id));
  if (!job.id) return res.status(404).json({ erro: 'Job não encontrado.' });
  res.json(job);
});

app.get('/pdfs/:id/texto', async (req, res) => {
  const job = await client.hGetAll(K.job(req.params.id));
  if (job.status !== 'concluido' || !job.resultado) {
    return res.status(409).json({ erro: `O job está "${job.status || 'inexistente'}".` });
  }
  res.type('text/plain; charset=utf-8').sendFile(job.resultado);
});

app.use((erro, req, res, next) => {
  res.status(400).json({ erro: erro.message });
});

const porta = Number(process.env.PDF_PORT ?? 3001);
const server = app.listen(porta, () => console.log(`Projeto PDF em http://localhost:${porta}`));

async function encerrar() { server.close(); await client.close(); }
process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
