import express from 'express';
import { conectar } from './redis.js';
import { FilaRedis } from './fila-redis.js';

const client = await conectar();
const fila = new FilaRedis(client, 'fila:emails');
const app = express();
app.use(express.json());

app.get('/', (req, res) => res.json({
  projeto: 'Fila de e-mails com Redis',
  rotas: ['POST /emails', 'GET /status']
}));

app.post('/emails', async (req, res) => {
  try {
    const { para, assunto } = req.body ?? {};
    if (typeof para !== 'string' || !para.includes('@') || typeof assunto !== 'string' || !assunto.trim()) {
      return res.status(400).json({ erro: 'Informe um e-mail válido em "para" e o campo "assunto".' });
    }
    const id = await fila.enfileirar({ para, assunto });
    return res.status(202).json({ id, status: 'enfileirado' });
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Não foi possível adicionar a tarefa.' });
  }
});

app.get('/status', async (req, res) => {
  try { res.json(await fila.tamanho()); }
  catch (erro) { res.status(500).json({ erro: erro.message }); }
});

const server = app.listen(Number(process.env.EMAIL_PORT ?? 3000), () =>
  console.log('API de e-mails em http://localhost:3000')
);

async function encerrar() {
  server.close();
  await client.close();
}
process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
