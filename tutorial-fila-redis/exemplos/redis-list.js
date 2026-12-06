import { createClient } from 'redis';
const client = createClient({ url: process.env.REDIS_URL ?? 'redis://localhost:6379' });
client.on('error', console.error);
await client.connect();

try {
  const fila = 'aula:fila:exemplo';
  await client.del(fila);
  await client.lPush(fila, 'tarefa-1');
  await client.lPush(fila, 'tarefa-2');
  await client.lPush(fila, 'tarefa-3');
  console.log('Fila (ordem interna):', await client.lRange(fila, 0, -1));
  console.log('Próxima a sair (sem remover):', await client.lIndex(fila, -1));
  console.log('Saiu:', await client.rPop(fila));
  console.log('Tamanho:', await client.lLen(fila));

  // Demonstração de movimento atômico para uma lista de processamento.
  await client.lPush(fila, 'tarefa-segura');
  const processando = `${fila}:processando`;
  const item = await client.lMove(fila, processando, 'RIGHT', 'LEFT');
  console.log('Movida para processamento:', item);
  await client.lRem(processando, 1, item);
  console.log('Confirmada. Restantes:', await client.lLen(fila));
} finally {
  await client.del(['aula:fila:exemplo', 'aula:fila:exemplo:processando']);
  await client.close();
}
