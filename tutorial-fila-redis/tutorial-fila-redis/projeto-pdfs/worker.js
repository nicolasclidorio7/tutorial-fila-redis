import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFParse } from 'pdf-parse';
import { conectar } from './redis.js';
import { K, publicar } from './chaves.js';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const resultados = path.join(aqui, 'resultados');
await mkdir(resultados, { recursive: true });

const workerId = process.argv[2] ?? 'pdf-worker-1';
const client = await conectar();
const bloqueante = await client.duplicate().connect();
let rodando = true;
for (const sinal of ['SIGINT', 'SIGTERM']) process.on(sinal, () => { rodando = false; });

async function atualizar(id, campos) {
  await client.hSet(K.job(id), campos);
}

async function processar(id) {
  const jobKey = K.job(id);
  const job = await client.hGetAll(jobKey);
  if (!job.id) throw new Error('Dados do PDF não encontrados.');

  await atualizar(id, { status: 'processando', worker: workerId, pagina: '0' });
  await publicar(client, 'processando', { id, nome: job.nome });

  const buffer = await readFile(job.caminho);
  const parser = new PDFParse({ data: buffer });
  try {
    const resultado = await parser.getText();
    const texto = resultado.text ?? '';
    const destino = path.join(resultados, `${id}.txt`);
    await writeFile(destino, texto, 'utf8');
    const paginas = resultado.total ?? resultado.pages?.length ?? 0;
    await atualizar(id, {
      status: 'concluido', pagina: String(paginas), paginas: String(paginas),
      resultado: destino, concluidoEm: String(Date.now())
    });
    await client.hIncrBy(K.contagem, 'concluidos', 1);
    await publicar(client, 'concluido', { id, nome: job.nome, paginas });
    console.log(`[${workerId}] concluído: ${job.nome} (${paginas} páginas)`);
  } finally {
    await parser.destroy();
  }
}

try {
  console.log(`[${workerId}] aguardando PDFs`);
  while (rodando) {
    const bruto = await bloqueante.blMove(K.fila, K.processando(workerId), 'RIGHT', 'LEFT', 5);
    if (!bruto) continue;
    const id = bruto;
    try {
      await processar(id);
      await client.lRem(K.processando(workerId), 1, bruto);
    } catch (erro) {
      const job = await client.hGetAll(K.job(id));
      const tentativas = Number(job.tentativas ?? 0) + 1;
      const campos = { tentativas: String(tentativas), ultimoErro: erro.message };
      if (tentativas < 3) {
        campos.status = 'na_fila';
        await client.multi()
          .hSet(K.job(id), campos)
          .lRem(K.processando(workerId), 1, bruto)
          .lPush(K.fila, id)
          .hIncrBy(K.contagem, 'retentativas', 1)
          .exec();
        await publicar(client, 'retentativa', { id, erro: erro.message, tentativas });
      } else {
        campos.status = 'erro';
        await client.multi()
          .hSet(K.job(id), campos)
          .lRem(K.processando(workerId), 1, bruto)
          .lPush(K.falhas, id)
          .hIncrBy(K.contagem, 'erros', 1)
          .exec();
        await publicar(client, 'erro', { id, erro: erro.message });
      }
      console.error(`[${workerId}] falha em ${id}: ${erro.message}`);
    }
  }
} finally {
  await bloqueante.close();
  await client.close();
}
