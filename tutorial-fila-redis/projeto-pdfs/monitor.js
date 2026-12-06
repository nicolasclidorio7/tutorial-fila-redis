import { conectar } from './redis.js';
import { K } from './chaves.js';

const client = await conectar();
const pubsub = client.duplicate();
await pubsub.connect();

function mostrar(evento) {
  const dado = JSON.parse(evento);
  console.log(`[${new Date(dado.em).toLocaleTimeString()}] ${dado.tipo}: ${dado.nome ?? dado.id ?? ''}`);
}

try {
  await pubsub.subscribe(K.eventos, mostrar);
  console.log('Monitor Redis ativo. Ctrl+C para sair.');
  setInterval(async () => {
    const [fila, falhas, concluidos, erros, retentativas, recentes] = await Promise.all([
      client.lLen(K.fila),
      client.lLen(K.falhas),
      client.hGet(K.contagem, 'concluidos'),
      client.hGet(K.contagem, 'erros'),
      client.hGet(K.contagem, 'retentativas'),
      client.zRange(K.jobs, 0, 9, { REV: true })
    ]);
    console.log(`\nFila: ${fila} | Falhas: ${falhas} | Concluídos: ${concluidos ?? 0} | Erros: ${erros ?? 0} | Retentativas: ${retentativas ?? 0}`);
    for (const id of recentes) {
      const job = await client.hGetAll(K.job(id));
      console.log(`- ${job.nome}: ${job.status} (${job.pagina ?? 0}/${job.paginas ?? '?'})`);
    }
  }, 5000);
  await new Promise(resolve => process.on('SIGINT', resolve));
} finally {
  await pubsub.unsubscribe(K.eventos);
  await pubsub.close();
  await client.close();
}
